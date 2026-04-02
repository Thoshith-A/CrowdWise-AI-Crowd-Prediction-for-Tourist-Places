'use client';

import { useState, useEffect } from 'react';
import { Car, Utensils, Heart, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface FacilityItem {
  id: string;
  name: string;
  type: 'parking' | 'restroom' | 'food' | 'first_aid';
  lat: number;
  lng: number;
  distance_m?: number;
  capacity?: number;
}

interface FacilitiesPanelProps {
  lat: number;
  lng: number;
  onSelectFacility?: (f: FacilityItem) => void;
  className?: string;
}

const typeConfig: Record<
  FacilityItem['type'],
  { icon: typeof Car; label: string; color: string }
> = {
  parking: { icon: Car, label: 'Parking', color: 'text-blue-400' },
  restroom: { icon: MapPin, label: 'Restroom', color: 'text-amber-400' },
  food: { icon: Utensils, label: 'Food', color: 'text-orange-400' },
  first_aid: { icon: Heart, label: 'First Aid', color: 'text-red-400' },
};

export function FacilitiesPanel({
  lat,
  lng,
  onSelectFacility,
  className,
}: FacilitiesPanelProps) {
  const [facilities, setFacilities] = useState<FacilityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>('all');

  useEffect(() => {
    setLoading(true);
    fetch(
      `/api/facilities/nearby?lat=${lat}&lng=${lng}&type=${typeFilter}`
    )
      .then((res) => res.json())
      .then((data) => {
        setFacilities(data.facilities ?? []);
      })
      .catch(() => setFacilities([]))
      .finally(() => setLoading(false));
  }, [lat, lng, typeFilter]);

  const openFacilityInGoogleMaps = (f: FacilityItem) => {
    const hasCoords =
      typeof f.lat === 'number' &&
      Number.isFinite(f.lat) &&
      typeof f.lng === 'number' &&
      Number.isFinite(f.lng);

    const typeQuery: Record<FacilityItem['type'], string> = {
      parking: 'parking',
      restroom: 'public restroom',
      food: 'restaurants',
      first_aid: 'hospital',
    };

    const base = typeQuery[f.type] ?? f.name;
    const query = hasCoords
      ? `${base} near ${f.lat},${f.lng}`
      : `${base} near ${f.name}`;

    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      query
    )}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card className={cn('', className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-display">Nearby facilities</CardTitle>
        <div className="flex flex-wrap gap-2 mt-2">
          {(['all', 'parking', 'restroom', 'food', 'first_aid'] as const).map(
            (t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={cn(
                  'text-xs px-2 py-1 rounded-md capitalize transition-colors',
                  typeFilter === t
                    ? 'bg-accent/20 text-accent'
                    : 'bg-white/5 text-white/70 hover:bg-white/10'
                )}
              >
                {t === 'all' ? 'All' : typeConfig[t].label}
              </button>
            )
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : facilities.length === 0 ? (
          <p className="text-sm text-white/50">No facilities found nearby.</p>
        ) : (
          // Only show facilities that match the active filter,
          // so items like banks/ATMs do not appear under "Food" etc.
          // (API may return mixed types, we enforce grouping here.)
          <ul className="space-y-2 max-h-64 overflow-y-auto">
            {(typeFilter === 'all'
              ? facilities
              : facilities.filter((f) => f.type === typeFilter)
            ).map((f) => {
              const config = typeConfig[f.type];
              const Icon = config.icon;
              return (
                <li
                  key={f.id}
                  className={cn(
                    'flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer',
                    config.color
                  )}
                  onClick={() => {
                    onSelectFacility?.(f);
                    openFacilityInGoogleMaps(f);
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">
                      {f.name}
                    </p>
                    <p className="text-xs text-white/50">
                      {f.distance_m != null ? `${f.distance_m} m away` : ''}
                      {f.capacity != null ? ` · ${f.capacity} spots` : ''}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
