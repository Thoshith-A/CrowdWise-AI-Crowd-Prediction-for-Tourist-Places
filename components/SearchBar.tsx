'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Loader2, MapPin, LocateFixed, Globe2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';
import { EarthEngineDialog } from '@/components/EarthEngineDialog';

const RECENT_KEY = 'crowdwise_recent_searches';
const MAX_RECENT = 5;

function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function addRecentSearch(query: string) {
  if (typeof window === 'undefined' || !query.trim()) return;
  const recent = getRecentSearches().filter((s) => s !== query);
  recent.unshift(query.trim());
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
}

export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ id: string; name: string; lat: number; lng: number }>>([]);
  const [appliedPlace, setAppliedPlace] = useState<{ id: string; name: string; lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [earthOpen, setEarthOpen] = useState(false);

  const loadRecent = useCallback(() => {
    setRecent(getRecentSearches());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    // If the value came from Satellite GIS Apply, use exact selected coordinates/place.
    if (appliedPlace) {
      addRecentSearch(appliedPlace.name);
      setShowDropdown(false);
      router.push(
        `/place/${encodeURIComponent(appliedPlace.id)}?name=${encodeURIComponent(appliedPlace.name)}&lat=${appliedPlace.lat}&lng=${appliedPlace.lng}`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data.places?.length > 0) {
        const first = data.places[0];
        addRecentSearch(first.name);
        router.push(`/place/${encodeURIComponent(first.id)}?name=${encodeURIComponent(first.name)}&lat=${first.lat}&lng=${first.lng}`);
        return;
      }
      addRecentSearch(q);
      router.push(`/place/custom?name=${encodeURIComponent(q)}&q=${encodeURIComponent(q)}`);
    } catch {
      addRecentSearch(q);
      router.push(`/place/custom?name=${encodeURIComponent(q)}&q=${encodeURIComponent(q)}`);
    } finally {
      setLoading(false);
      setSuggestions([]);
      setShowDropdown(false);
    }
  };

  const handleInputChange = async (value: string) => {
    setAppliedPlace(null);
    setQuery(value);
    if (value.length < 2) {
      setSuggestions([]);
      setShowDropdown(true);
      loadRecent();
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/places/search?q=${encodeURIComponent(value)}`);
      const data = await res.json();
      setSuggestions(data.places ?? []);
      setShowDropdown(true);
    } catch {
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const selectPlace = (place: { id: string; name: string; lat: number; lng: number }) => {
    setAppliedPlace(null);
    addRecentSearch(place.name);
    setQuery(place.name);
    setShowDropdown(false);
    router.push(`/place/${encodeURIComponent(place.id)}?name=${encodeURIComponent(place.name)}&lat=${place.lat}&lng=${place.lng}`);
  };

  const handleUseMyLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      toast({ title: 'Location not supported', description: 'Your browser does not support geolocation.', variant: 'destructive' });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `/api/places/nearby?lat=${latitude}&lng=${longitude}&radius_km=15`
          );
          const data = await res.json();
          const places = (data.places ?? []) as Array<{
            id: string;
            name: string;
            lat: number;
            lng: number;
          }>;
          if (!places.length) {
            toast({
              title: 'No nearby attractions found',
              description: 'Try searching by name instead.',
            });
            return;
          }
          const first = places[0];
          addRecentSearch(first.name);
          router.push(
            `/place/${encodeURIComponent(first.id)}?name=${encodeURIComponent(
              first.name
            )}&lat=${first.lat}&lng=${first.lng}`
          );
        } catch {
          toast({
            title: 'Could not find nearby places',
            description: 'Please try again or search by name.',
            variant: 'destructive',
          });
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          toast({
            title: 'Location permission denied',
            description: 'Enable location access in your browser settings.',
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Could not get your location',
            description: 'Please try again.',
            variant: 'destructive',
          });
        }
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const handleOpenEarthEngine = () => {
    setEarthOpen(true);
  };

  return (
    <div className={cn('relative w-full', className)}>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
          <Input
            type="search"
            placeholder="Search any tourist place..."
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => { setShowDropdown(true); loadRecent(); }}
            onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
            className="pl-10 h-12 text-base bg-white/5 border-white/20"
            autoComplete="off"
          />
          {(loading || locating) && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-accent animate-spin" />
          )}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="h-12 w-12"
          onClick={handleOpenEarthEngine}
          title="Open Earth Engine"
        >
          <Globe2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="h-12 w-12"
          onClick={handleUseMyLocation}
          disabled={loading || locating}
          title="Use my current location"
        >
          <LocateFixed className="h-4 w-4" />
        </Button>
        <Button type="submit" size="lg" className="h-12 px-6" disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </Button>
      </form>
      {showDropdown && (suggestions.length > 0 || recent.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-2 rounded-xl border border-white/10 bg-surface shadow-xl z-50 overflow-hidden">
          {suggestions.length > 0 ? (
            suggestions.map((place) => (
              <button
                key={place.id}
                type="button"
                className="w-full px-4 py-3 text-left hover:bg-white/10 flex items-center gap-3"
                onMouseDown={(e) => { e.preventDefault(); selectPlace(place); }}
              >
                <MapPin className="h-4 w-4 text-accent shrink-0" />
                <span className="text-foreground">{place.name}</span>
              </button>
            ))
          ) : (
            recent.map((r) => (
              <button
                key={r}
                type="button"
                className="w-full px-4 py-3 text-left hover:bg-white/10 text-white/80 flex items-center gap-3"
                onMouseDown={(e) => { e.preventDefault(); setQuery(r); handleInputChange(r); }}
              >
                <Search className="h-4 w-4 text-white/50 shrink-0" />
                <span>{r}</span>
              </button>
            ))
          )}
        </div>
      )}
      <EarthEngineDialog
        open={earthOpen}
        onOpenChange={setEarthOpen}
        onApplyPlace={(place) => {
          // Apply selected location into the search bar for user-controlled search.
          setAppliedPlace(place);
          setQuery(place.name);
          setSuggestions([place]);
          setShowDropdown(false);
        }}
      />
    </div>
  );
}
