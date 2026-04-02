import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const querySchema = z.object({
  q: z.string().min(1).max(200),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({ q: searchParams.get('q') ?? '' });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid query', places: [] }, { status: 400 });
    }
    const { q } = parsed.data;
    const googleKey = process.env.GOOGLE_PLACES_API_KEY;
    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

    // If Google isn't configured, use Mapbox geocoding for global coverage.
    if (!googleKey) {
      const mb = mapboxToken ? await mapboxGeocode(q, mapboxToken) : null;
      if (mb && mb.length > 0) return NextResponse.json({ places: mb });
      logger.warn('Places search: no GOOGLE_PLACES_API_KEY and Mapbox geocode failed');
      return NextResponse.json({ places: getFallbackPlaces(q) });
    }
    const url = new URL('https://maps.googleapis.com/maps/api/place/autocomplete/json');
    url.searchParams.set('input', q);
    url.searchParams.set('key', googleKey);
    url.searchParams.set('types', 'establishment|geocode');
    const res = await fetch(url.toString());
    const data = (await res.json()) as {
      predictions?: Array<{
        place_id: string;
        description: string;
        structured_formatting?: { main_text: string };
      }>;
      status?: string;
    };
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      logger.warn('Google Places autocomplete error', { status: data.status });
      const geocoded = await geocodeAddress(q, googleKey);
      if (geocoded) {
        return NextResponse.json({
          places: [{ id: `geocode-${q}`, name: q.trim(), lat: geocoded.lat, lng: geocoded.lng }],
        });
      }
      const mb = mapboxToken ? await mapboxGeocode(q, mapboxToken) : null;
      if (mb && mb.length > 0) return NextResponse.json({ places: mb });
      return NextResponse.json({ places: getFallbackPlaces(q) });
    }
    const predictions = data.predictions ?? [];

    // If autocomplete has no results, geocode the raw text (works well for regions/cities/landmarks).
    if (predictions.length === 0) {
      const geocoded = await geocodeAddress(q, googleKey);
      if (geocoded) {
        return NextResponse.json({
          places: [{ id: `geocode-${q}`, name: q.trim(), lat: geocoded.lat, lng: geocoded.lng }],
        });
      }
      const mb = mapboxToken ? await mapboxGeocode(q, mapboxToken) : null;
      if (mb && mb.length > 0) return NextResponse.json({ places: mb });
      return NextResponse.json({ places: getFallbackPlaces(q) });
    }

    const places = await Promise.all(
      predictions.slice(0, 5).map(async (p) => {
        const details = await getPlaceDetails(p.place_id, googleKey);
        return {
          id: p.place_id,
          name: p.structured_formatting?.main_text ?? p.description,
          lat: details?.lat ?? 0,
          lng: details?.lng ?? 0,
        };
      })
    );
    const validPlaces = places.filter((p) => p.lat !== 0 || p.lng !== 0);
    if (validPlaces.length > 0) {
      return NextResponse.json({ places: validPlaces });
    }
    // Fallback: try Geocoding API when Place Details had no geometry
    const geocoded = await geocodeAddress(q, googleKey);
    if (geocoded) {
      return NextResponse.json({
        places: [{ id: `geocode-${q}`, name: q.trim(), lat: geocoded.lat, lng: geocoded.lng }],
      });
    }
    const mb = mapboxToken ? await mapboxGeocode(q, mapboxToken) : null;
    if (mb && mb.length > 0) return NextResponse.json({ places: mb });
    return NextResponse.json({ places: getFallbackPlaces(q) });
  } catch (err) {
    logger.error('Places search failed', { error: String(err) });
    return NextResponse.json(
      { error: 'Search failed', places: [] },
      { status: 500 }
    );
  }
}

async function getPlaceDetails(
  placeId: string,
  apiKey: string
): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
    url.searchParams.set('place_id', placeId);
    url.searchParams.set('fields', 'geometry');
    url.searchParams.set('key', apiKey);
    const res = await fetch(url.toString());
    const data = (await res.json()) as {
      result?: { geometry?: { location?: { lat: number; lng: number } } };
      status?: string;
    };
    const loc = data.result?.geometry?.location;
    return loc ? { lat: loc.lat, lng: loc.lng } : null;
  } catch {
    return null;
  }
}

async function geocodeAddress(
  address: string,
  apiKey: string
): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.searchParams.set('address', address);
    url.searchParams.set('key', apiKey);
    const res = await fetch(url.toString());
    const data = (await res.json()) as {
      results?: Array<{ geometry?: { location?: { lat: number; lng: number } } }>;
      status?: string;
    };
    const loc = data.results?.[0]?.geometry?.location;
    return loc ? { lat: loc.lat, lng: loc.lng } : null;
  } catch {
    return null;
  }
}

async function mapboxGeocode(
  query: string,
  token: string
): Promise<Array<{ id: string; name: string; lat: number; lng: number }> | null> {
  try {
    const url = new URL(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`
    );
    url.searchParams.set('access_token', token);
    url.searchParams.set('autocomplete', 'true');
    url.searchParams.set('limit', '5');
    // place_name is localized; keep it for UI quality.
    const res = await fetch(url.toString());
    const data = (await res.json()) as {
      features?: Array<{
        id?: string;
        place_name?: string;
        center?: [number, number];
      }>;
    };
    const features = data.features ?? [];
    const places = features
      .map((f) => {
        const center = f.center;
        if (!center || center.length !== 2) return null;
        const [lng, lat] = center;
        return {
          id: f.id ?? `mapbox-${query}-${lat}-${lng}`,
          name: f.place_name ?? query.trim(),
          lat,
          lng,
        };
      })
      .filter(Boolean) as Array<{ id: string; name: string; lat: number; lng: number }>;
    return places;
  } catch {
    return null;
  }
}

function getFallbackPlaces(query: string): Array<{ id: string; name: string; lat: number; lng: number }> {
  const lower = query.toLowerCase();
  const known: Array<{ name: string; lat: number; lng: number }> = [
    { name: 'Eiffel Tower', lat: 48.8584, lng: 2.2945 },
    { name: 'Colosseum', lat: 41.8902, lng: 12.4922 },
    { name: 'Statue of Liberty', lat: 40.6892, lng: -74.0445 },
    { name: 'Taj Mahal', lat: 27.1751, lng: 78.0421 },
    { name: 'Louvre Museum', lat: 48.8606, lng: 2.3376 },
    { name: 'Times Square', lat: 40.758, lng: -73.9855 },
    { name: 'Sagrada Familia', lat: 41.4036, lng: 2.1744 },
    { name: 'Big Ben', lat: 51.5007, lng: -0.1246 },
    { name: 'Tirumala', lat: 13.6831, lng: 79.3493 },
    { name: 'Tirupati', lat: 13.6288, lng: 79.4192 },
    { name: 'Venkateswara Temple Tirumala', lat: 13.6831, lng: 79.3493 },
  ];
  const matched = known.filter((p) => p.name.toLowerCase().includes(lower) || lower.includes(p.name.toLowerCase()));
  if (matched.length > 0) {
    return matched.slice(0, 5).map((p, i) => ({ ...p, id: `fallback-${i}-${p.name.replace(/\s/g, '')}` }));
  }
  return [{ id: 'custom', name: query.trim(), lat: 0, lng: 0 }];
}
