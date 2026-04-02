'use client';

import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { MapPin, Clock, Navigation } from 'lucide-react';
import { getDirections } from '@/lib/mapbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface TravelPlannerProps {
  placeName: string;
  placeLat: number;
  placeLng: number;
  preferredDate?: string;
  className?: string;
}

export function TravelPlanner({
  placeName,
  placeLat,
  placeLng,
  preferredDate,
  className,
}: TravelPlannerProps) {
  const { toast } = useToast();
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<{
    recommended_departure_time: string;
    recommended_arrival_time: string;
    estimated_travel_minutes: number;
    recommended_duration_minutes: number;
    best_experience_window_start: string;
    best_experience_window_end: string;
    tips: string[];
  } | null>(null);
  const [directions, setDirections] = useState<{ durationMinutes: number; distanceKm: number } | null>(null);
  const [useMyLocation, setUseMyLocation] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [visitDate, setVisitDate] = useState(preferredDate ?? todayStr);
  const [visitTime, setVisitTime] = useState('');

  useEffect(() => {
    if (userLat == null || userLng == null) {
      setDirections(null);
      return;
    }
    getDirections(
      { lng: userLng, lat: userLat },
      { lng: placeLng, lat: placeLat }
    ).then((res) => {
      if (res) setDirections({ durationMinutes: res.durationMinutes, distanceKm: res.distanceKm });
      else setDirections(null);
    });
  }, [userLat, userLng, placeLat, placeLng]);

  const getLocation = () => {
    if (!navigator.geolocation) {
      toast({ title: 'Geolocation not supported', variant: 'destructive' });
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLat(pos.coords.latitude);
        setUserLng(pos.coords.longitude);
        setUseMyLocation(true);
        setLoading(false);
      },
      () => {
        toast({ title: 'Could not get location', variant: 'destructive' });
        setLoading(false);
      }
    );
  };

  const fetchPlan = () => {
    const lat = userLat ?? placeLat;
    const lng = userLng ?? placeLng;
    if (lat === placeLat && lng === placeLng) {
      toast({ title: 'Enter your starting location or use "Use my location"' });
      return;
    }
    setLoading(true);
    fetch('/api/ai/visit-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        place_name: placeName,
        user_lat: lat,
        user_lng: lng,
        preferred_date: visitDate,
        preferred_time: visitTime || null,
        place_lat: placeLat,
        place_lng: placeLng,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setPlan(data);
      })
      .catch(() => {
        toast({ title: 'Failed to generate plan', variant: 'destructive' });
      })
      .finally(() => setLoading(false));
  };

  return (
    <Card className={cn('', className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-display flex items-center gap-2">
          <Navigation className="h-4 w-4 text-accent" />
          Travel & wait time
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2">
          <Label>Starting point</Label>
          <div className="flex gap-2">
            <Input
              type="number"
              step="any"
              placeholder="Lat"
              value={userLat ?? ''}
              onChange={(e) => setUserLat(e.target.value ? parseFloat(e.target.value) : null)}
              className="flex-1"
            />
            <Input
              type="number"
              step="any"
              placeholder="Lng"
              value={userLng ?? ''}
              onChange={(e) => setUserLng(e.target.value ? parseFloat(e.target.value) : null)}
              className="flex-1"
            />
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={getLocation}
              disabled={loading}
            >
              <MapPin className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-white/50">
            Use the button to use your current location.
          </p>
        </div>
        <div className="grid gap-2">
          <Label>When do you plan to visit?</Label>
          <div className="flex gap-2">
            <Input
              type="date"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value || todayStr)}
              className="flex-1"
            />
            <Input
              type="time"
              value={visitTime}
              onChange={(e) => setVisitTime(e.target.value)}
              className="flex-1"
            />
          </div>
          <p className="text-xs text-white/50">
            If today, recommendations will avoid times that are already past and start after now.
          </p>
        </div>
        {directions && (
          <div className="rounded-lg bg-white/5 border border-white/10 p-3 text-sm">
            <p className="text-white/70">
              <strong className="text-foreground">Mapbox directions:</strong> {directions.durationMinutes} min drive, {directions.distanceKm.toFixed(1)} km
            </p>
          </div>
        )}
        <Button
          className="w-full"
          onClick={fetchPlan}
          disabled={loading || userLat == null || userLng == null}
        >
          {loading ? 'Calculating...' : 'Get recommended departure time'}
        </Button>

        {plan && (
          <div className="rounded-lg bg-white/5 border border-white/10 p-4 space-y-3">
            <div className="flex items-center gap-2 text-accent">
              <Clock className="h-4 w-4" />
              <span className="font-medium">Timeline</span>
            </div>
            <p className="text-sm">
              Leave at <strong>{plan.recommended_departure_time}</strong> → Arrive at{' '}
              <strong>{plan.recommended_arrival_time}</strong> (travel:{' '}
              {plan.estimated_travel_minutes} min). Best experience:{' '}
              {plan.best_experience_window_start}–{plan.best_experience_window_end} (
              {plan.recommended_duration_minutes} min visit).
            </p>
            {plan.tips?.length > 0 && (
              <ul className="text-xs text-white/70 space-y-1">
                {plan.tips.map((tip, i) => (
                  <li key={i}>• {tip}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
