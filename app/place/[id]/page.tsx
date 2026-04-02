'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  MapPin,
  Clock,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { CrowdGauge } from '@/components/CrowdGauge';
import { CrowdBadge } from '@/components/CrowdBadge';
import { HourlyCrowdChart } from '@/components/HourlyCrowdChart';
import { WeeklyCrowdChart } from '@/components/WeeklyCrowdChart';
import { AlternativeCard } from '@/components/AlternativeCard';
import { MapView, MapMarker } from '@/components/MapView';
import { FacilitiesPanel } from '@/components/FacilitiesPanel';
import { TravelPlanner } from '@/components/TravelPlanner';
import type { CrowdPredictionResponse } from '@/app/api/ai/crowd-prediction/route';
import type { AlternativeItem } from '@/app/api/ai/alternatives/route';

function PlaceContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const placeId = decodeURIComponent((params?.id as string) ?? '');
  const name = searchParams.get('name') ?? placeId;
  const lat = searchParams.get('lat') ? parseFloat(searchParams.get('lat')!) : null;
  const lng = searchParams.get('lng') ? parseFloat(searchParams.get('lng')!) : null;

  const [prediction, setPrediction] = useState<CrowdPredictionResponse | null>(null);
  const [alternatives, setAlternatives] = useState<AlternativeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMapStyle, setShowMapStyle] = useState<'dark' | 'street' | 'satellite' | 'heat'>(
    'dark'
  );
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);
  const [showAlternatives, setShowAlternatives] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);

  const center = { lat: lat ?? 48.8584, lng: lng ?? 2.2945 };
  const openInGoogleMaps = (p: { name: string; lat?: number; lng?: number }) => {
    const hasCoords =
      typeof p.lat === 'number' &&
      Number.isFinite(p.lat) &&
      typeof p.lng === 'number' &&
      Number.isFinite(p.lng);
    const query = hasCoords ? `${p.lat},${p.lng}` : p.name;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openGoogleDirections = (p: { name: string; lat?: number; lng?: number }) => {
    const hasCoords =
      typeof p.lat === 'number' &&
      Number.isFinite(p.lat) &&
      typeof p.lng === 'number' &&
      Number.isFinite(p.lng);
    const dest = hasCoords ? `${p.lat},${p.lng}` : p.name;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const now = new Date();
  const currentHour = now.getHours();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayOfWeek = dayNames[now.getDay()];
  const targetDate = now.toISOString().slice(0, 10);

  const fetchCrowd = useCallback(async () => {
    if (!name) return;
    setLoading(true);
    setError(null);
    try {
      let weather = { condition: 'unknown' as string, temp_c: 20 };
      if (lat != null && lng != null) {
        try {
          const wRes = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
          const wData = await wRes.json();
          weather = { condition: wData.condition ?? 'unknown', temp_c: wData.temp_c ?? 20 };
        } catch {
          // keep default
        }
      }
      const res = await fetch('/api/ai/crowd-prediction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place_id: placeId,
          place_name: name,
          lat: center.lat,
          lng: center.lng,
          category: 'attraction',
          weather: { condition: weather.condition, temp_c: weather.temp_c },
          target_date: targetDate,
          target_hour: currentHour,
          day_of_week: dayOfWeek,
        }),
      });
      const data = await res.json();
      if (data.error && !data.fallback) throw new Error(data.error);
      setPrediction(data.crowd_score != null ? data : null);
    } catch (e) {
      setError('Failed to load crowd prediction.');
      setPrediction(null);
    } finally {
      setLoading(false);
    }
  }, [placeId, name, lat, lng, center.lat, center.lng, targetDate, currentHour, dayOfWeek]);

  const fetchAlternatives = useCallback(async () => {
    if (!name || lat == null || lng == null) return;
    try {
      const res = await fetch('/api/ai/alternatives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place_name: name,
          lat,
          lng,
          radius_km: 10,
          current_crowd_score: prediction?.crowd_score ?? 50,
        }),
      });
      const data = await res.json();
      setAlternatives(data.alternatives ?? []);
    } catch {
      setAlternatives([]);
    }
  }, [name, lat, lng, prediction?.crowd_score]);

  useEffect(() => {
    fetchCrowd();
  }, [fetchCrowd]);

  useEffect(() => {
    if (prediction) fetchAlternatives();
  }, [prediction, fetchAlternatives]);

  const requestNotification = () => {
    if (!('Notification' in window)) {
      toast({ title: 'Notifications not supported', variant: 'destructive' });
      return;
    }
    if (Notification.permission === 'granted') {
      const best = prediction?.best_times_today?.[0] ?? '09:00-11:00';
      new Notification('CrowdWise reminder', {
        body: `Best time to visit ${name} today: ${best}. Less crowded now!`,
      });
      toast({ title: 'Reminder set', description: `We'll remind you for ${best}` });
      return;
    }
    Notification.requestPermission().then((p) => {
      if (p === 'granted') {
        toast({ title: 'Notifications enabled', description: "We'll remind you at the best time." });
      } else {
        toast({ title: 'Notifications blocked', variant: 'destructive' });
      }
    });
  };

  const mapMarkers: MapMarker[] = [
    { id: 'main', name, lat: center.lat, lng: center.lng, crowdScore: prediction?.crowd_score },
    ...alternatives.slice(0, 5).map((a, i) => ({
      id: a.name + i,
      name: a.name,
      lat: a.lat,
      lng: a.lng,
      crowdScore: a.crowd_score,
    })),
  ].filter((m) => m.lat !== 0 || m.lng !== 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => openInGoogleMaps({ name, lat: center.lat, lng: center.lng })}
              className="text-left w-full"
              title="Open in Google Maps"
            >
              <h1 className="font-display text-xl font-semibold truncate hover:text-accent transition-colors">
                {name || 'Place'}
              </h1>
            </button>
            {lat != null && lng != null && (
              <p className="text-xs text-white/50 truncate">
                {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-8">
        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-danger/10 border border-danger/30 text-danger px-4 py-3">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="text-sm">{error}</span>
            <Button variant="ghost" size="sm" onClick={fetchCrowd}>
              Retry
            </Button>
          </div>
        )}

        {/* Crowd score & gauge */}
        <section className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-display flex items-center justify-between">
                <span>Real-time crowd score</span>
                {prediction && (
                  <CrowdBadge score={prediction.crowd_score} label={prediction.crowd_label} size="sm" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                <div className="flex justify-center py-8">
                  <Skeleton className="h-40 w-40 rounded-full" />
                </div>
              ) : prediction ? (
                <>
                  <div className="flex justify-center">
                    <CrowdGauge
                      score={prediction.crowd_score}
                      label={prediction.crowd_label}
                      size={200}
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-white/65">
                    <div className="rounded-lg border border-white/10 bg-white/3 p-2">
                      <p className="font-semibold text-xs text-white/85">Time &amp; calendar</p>
                      <p className="mt-1">
                        Current hour, day of week and season (weekend vs weekday, holidays, peak season).
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/3 p-2">
                      <p className="font-semibold text-xs text-white/85">Weather &amp; comfort</p>
                      <p className="mt-1">
                        Temperature, rain risk and outdoor comfort that usually change how many people come.
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/3 p-2">
                      <p className="font-semibold text-xs text-white/85">Local events</p>
                      <p className="mt-1">
                        Nearby festivals, public holidays, office hours and special events that boost footfall.
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/3 p-2">
                      <p className="font-semibold text-xs text-white/85">Crowd history</p>
                      <p className="mt-1">
                        Typical hourly and weekly patterns for similar places to smooth out random spikes.
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-white/60 text-center py-8">No prediction available.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-display">At a glance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <>
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </>
              ) : prediction ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-white/60">Predicted wait</span>
                    <span className="font-medium flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {prediction.predicted_wait_minutes} min
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/60">Confidence</span>
                    <span className="font-medium">{prediction.confidence}%</span>
                  </div>
                  {prediction.reasoning && (
                    <p className="text-sm text-white/70 pt-2 border-t border-white/10">
                      {prediction.reasoning}
                    </p>
                  )}
                  {prediction.best_times_today?.length > 0 && (
                    <div className="pt-2">
                      <p className="text-xs text-white/50 mb-2">Best times today</p>
                      <div className="flex flex-wrap gap-2">
                        {prediction.best_times_today.map((t) => (
                          <span
                            key={t}
                            className="text-xs px-2 py-1 rounded-md bg-success/20 text-success border border-success/30"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="mt-2 w-full"
                        onClick={requestNotification}
                      >
                        <Bell className="h-4 w-4 mr-2" />
                        Remind me when it&apos;s less crowded
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-white/60">Load a prediction to see wait time and tips.</p>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Hourly & weekly */}
        {prediction && (
          <section className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-display">Hourly crowd today</CardTitle>
              </CardHeader>
              <CardContent>
                <HourlyCrowdChart
                  data={prediction.hourly_forecast}
                  bestTimes={prediction.best_times_today}
                  currentHour={currentHour}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-display">Weekly pattern</CardTitle>
              </CardHeader>
              <CardContent>
                <WeeklyCrowdChart data={prediction.weekly_pattern} />
              </CardContent>
            </Card>
          </section>
        )}

        {/* Map */}
        {(lat != null && lng != null) && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <MapPin className="h-4 w-4 text-accent" />
                Map
              </CardTitle>
              <div className="flex gap-1">
                {(['dark', 'street', 'satellite', 'heat'] as const).map((s) => (
                  <Button
                    key={s}
                    variant={showMapStyle === s ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setShowMapStyle(s)}
                  >
                    {s === 'heat' ? 'Heat Map' : s}
                  </Button>
                ))}
              </div>
            </div>
            <MapView
              center={center}
              zoom={14}
              markers={mapMarkers}
              selectedId={selectedMarker?.id}
              onSelectMarker={setSelectedMarker}
              style={showMapStyle === 'satellite' ? 'satellite' : 'dark'}
              mode={showMapStyle === 'heat' ? 'heat' : 'standard'}
              className="h-[360px]"
            />
            <div className="mt-2 flex justify-end">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  openGoogleDirections({
                    name,
                    lat: center.lat,
                    lng: center.lng,
                  })
                }
              >
                <MapPin className="h-4 w-4 mr-1" />
                Get Directions
              </Button>
            </div>
            {selectedMarker && (
              <button
                type="button"
                onClick={() =>
                  openGoogleDirections({
                    name: selectedMarker.name,
                    lat: selectedMarker.lat,
                    lng: selectedMarker.lng,
                  })
                }
                className="mt-2 p-3 rounded-lg bg-white/5 border border-white/10 w-full text-left hover:border-accent/30 transition-colors"
                title="Open in Google Maps"
              >
                <p className="font-medium">{selectedMarker.name}</p>
                {selectedMarker.crowdScore != null && (
                  <CrowdBadge score={selectedMarker.crowdScore} size="sm" className="mt-1" />
                )}
              </button>
            )}
          </section>
        )}

        {/* Alternatives */}
        <section>
          <button
            className="flex items-center gap-2 w-full font-display text-base font-semibold text-foreground mb-3"
            onClick={() => setShowAlternatives((v) => !v)}
          >
            Alternative destinations (less crowded)
            {showAlternatives ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <AnimatePresence>
            {showAlternatives && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {alternatives.length === 0 && !loading && (
                    <p className="text-white/50 col-span-full">No alternatives loaded.</p>
                  )}
                  {alternatives.map((alt, i) => (
                    <AlternativeCard
                      key={alt.name + i}
                      data={alt}
                      index={i}
                      onSelect={() =>
                        window.open(
                          `/place/${encodeURIComponent(`alt-${i}-${alt.name}`)}?name=${encodeURIComponent(alt.name)}&lat=${alt.lat}&lng=${alt.lng}`,
                          '_self'
                        )
                      }
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Two columns: Facilities + Travel planner */}
        <section className="grid md:grid-cols-2 gap-6">
          {lat != null && lng != null && (
            <>
              <FacilitiesPanel lat={lat} lng={lng} />
              <TravelPlanner
                placeName={name}
                placeLat={lat}
                placeLng={lng}
                preferredDate={targetDate}
              />
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default function PlacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Skeleton className="h-12 w-64" />
        </div>
      }
    >
      <PlaceContent />
    </Suspense>
  );
}
