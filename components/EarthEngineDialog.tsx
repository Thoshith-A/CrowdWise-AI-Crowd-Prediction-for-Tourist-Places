'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LocateFixed, X, Compass } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MapView, MapMarker } from '@/components/MapView';
import { useToast } from '@/components/ui/use-toast';

interface EarthEngineDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApplyPlace?: (place: { id: string; name: string; lat: number; lng: number }) => void;
}

async function searchPlaceByText(query: string): Promise<{ id: string; name: string; lat: number; lng: number } | null> {
  try {
    const res = await fetch(`/api/places/search?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    const places = (data.places ?? []) as Array<{ id: string; name: string; lat: number; lng: number }>;
    const firstValid = places.find((p) => p.lat !== 0 || p.lng !== 0);
    return firstValid ?? null;
  } catch {
    return null;
  }
}

async function reverseGeocodeName(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    const name =
      data?.address?.attraction ||
      data?.address?.tourism ||
      data?.address?.suburb ||
      data?.address?.city_district ||
      data?.address?.city ||
      data?.address?.town ||
      data?.address?.village ||
      data?.display_name;
    return typeof name === 'string' && name.trim().length > 0 ? name.trim() : null;
  } catch {
    return null;
  }
}

export function EarthEngineDialog({ open, onOpenChange, onApplyPlace }: EarthEngineDialogProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [selected, setSelected] = useState<{ lat: number; lng: number } | null>(null);
  const [center, setCenter] = useState<{ lat: number; lng: number }>({
    lat: 20.5937, // default to India, similar to your AgroScope view
    lng: 78.9629,
  });
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  // Set map center from geolocation once when dialog opens.
  useEffect(() => {
    if (!open || typeof window === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCenter({ lat: latitude, lng: longitude });
        setSelected({ lat: latitude, lng: longitude });
      },
      () => {
        // ignore; keep default center
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [open]);

  const handleUseMyLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      toast({
        title: 'Location not supported',
        description: 'Your browser does not support geolocation.',
        variant: 'destructive',
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCenter({ lat: latitude, lng: longitude });
        setSelected({ lat: latitude, lng: longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast({
          title: 'Could not get your location',
          description: 'Please try again or click on the map.',
          variant: 'destructive',
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirm = async () => {
    const coords = selected ?? center;
    if (!coords) return;
    setLoading(true);
    try {
      // Prefer a human-friendly location name for search bar accuracy.
      const coordQuery = `${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`;
      const reverseName = await reverseGeocodeName(coords.lat, coords.lng);
      const resolvedFromName = reverseName ? await searchPlaceByText(reverseName) : null;
      const resolvedFromCoords = resolvedFromName ? null : await searchPlaceByText(coordQuery);
      const first =
        resolvedFromName ??
        resolvedFromCoords ?? {
          id: `coords-${coords.lat.toFixed(6)}-${coords.lng.toFixed(6)}`,
          name: reverseName ?? coordQuery,
          lat: coords.lat,
          lng: coords.lng,
        };

      if (onApplyPlace) {
        onApplyPlace(first);
        onOpenChange(false);
        toast({
          title: 'Applied to search',
          description: 'Location has been added to the search bar. Click Search to run AI crowd analysis.',
        });
        return;
      }
      onOpenChange(false);
      router.push(
        `/place/${encodeURIComponent(first.id)}?name=${encodeURIComponent(
          first.name
        )}&lat=${first.lat}&lng=${first.lng}`
      );
    } catch {
      toast({
        title: 'Could not apply this location',
        description: 'Please try again or click another point on the map.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const markers: MapMarker[] =
    selected != null
      ? [
          {
            id: 'selected',
            name: 'Selected location',
            lat: selected.lat,
            lng: selected.lng,
          },
        ]
      : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <DialogTitle>Satellite GIS Map Interface</DialogTitle>
              <DialogDescription>
                Satellite map interface for geospatial analysis, typically powered by Leaflet.js, Esri satellite tiles,
                OpenStreetMap, Google Earth Engine, or Mapbox GL JS.
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <button
                type="button"
                className="rounded-full border border-white/10 bg-white/5 p-1 text-white/70 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </DialogClose>
          </div>
        </DialogHeader>
        <div className="mt-3 flex min-h-[420px] flex-col gap-4 md:flex-row">
          {/* Map area */}
          <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-xl border border-white/10">
            <MapView
              center={center}
              zoom={selected ? 13 : 5}
              markers={markers}
              style="satellite"
              onMapClick={(coords) => setSelected(coords)}
              className="h-full"
            />
          </div>

          {/* Right-hand control panel (like your crop monitor) */}
          <div className="flex w-full flex-col justify-between rounded-xl border border-white/10 bg-black/40 p-4 md:w-80">
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">
                  Target location
                </p>
                <p className="mt-1 text-sm text-white">
                  {selected
                    ? `${selected.lat.toFixed(4)}, ${selected.lng.toFixed(4)}`
                    : 'No location selected'}
                </p>
                <p className="mt-1 text-xs text-white/50">
                  Click anywhere on the map, or use your current location.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-center"
                  onClick={handleUseMyLocation}
                  disabled={locating || loading}
                >
                  <LocateFixed className="mr-2 h-4 w-4" />
                  Use Current Location
                </Button>
                <Button
                  type="button"
                  className="w-full justify-center"
                  onClick={handleConfirm}
                  disabled={loading}
                >
                  <Compass className="mr-2 h-4 w-4" />
                  {loading ? 'Applying…' : 'Apply'}
                </Button>
              </div>
            </div>

            <p className="mt-4 text-[11px] leading-snug text-white/45">
              Apply takes this map point and auto-fills your homepage search input with a location
              name (or coordinates fallback), so you can run AI crowd analysis instantly.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

