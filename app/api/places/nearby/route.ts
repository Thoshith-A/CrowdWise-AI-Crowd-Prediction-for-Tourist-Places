import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const querySchema = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  radius_km: z.coerce.number().min(1).max(50).optional().default(10),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    lat: searchParams.get('lat'),
    lng: searchParams.get('lng'),
    radius_km: searchParams.get('radius_km') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid params', places: [] }, { status: 400 });
  }

  const { lat, lng, radius_km } = parsed.data;
  const googleKey = process.env.GOOGLE_PLACES_API_KEY;
  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  // Try Google Places Nearby Search for tourist attractions / POIs.
  if (googleKey) {
    try {
      const url = new URL(
        'https://maps.googleapis.com/maps/api/place/nearbysearch/json'
      );
      url.searchParams.set('location', `${lat},${lng}`);
      url.searchParams.set('radius', String(radius_km * 1000));
      url.searchParams.set('type', 'tourist_attraction');
      url.searchParams.set('key', googleKey);

      const res = await fetch(url.toString());
      const data = (await res.json()) as {
        status?: string;
        results?: Array<{
          place_id?: string;
          name?: string;
          geometry?: { location?: { lat: number; lng: number } };
        }>;
        error_message?: string;
      };

      if (data.status === 'OK' && data.results) {
        const places = data.results
          .map((r) => {
            const loc = r.geometry?.location;
            if (!r.place_id || !r.name || !loc) return null;
            return {
              id: r.place_id,
              name: r.name,
              lat: loc.lat,
              lng: loc.lng,
            };
          })
          .filter(Boolean) as NearbyPlace[];

        if (places.length > 0) {
          return NextResponse.json({ places });
        }
      } else if (data.status && data.status !== 'ZERO_RESULTS') {
        logger.warn('Places nearby Google error', {
          status: data.status,
          message: data.error_message,
        });
      }
    } catch (e) {
      logger.error('Places nearby Google request failed', { error: String(e) });
    }
  }

  // Fallback: Mapbox POI search near location.
  if (mapboxToken) {
    try {
      const url = new URL(
        'https://api.mapbox.com/geocoding/v5/mapbox.places/tourist%20attraction.json'
      );
      url.searchParams.set('access_token', mapboxToken);
      url.searchParams.set('proximity', `${lng},${lat}`);
      url.searchParams.set('types', 'poi');
      url.searchParams.set('limit', '5');

      const res = await fetch(url.toString());
      const data = (await res.json()) as {
        features?: Array<{
          id?: string;
          text?: string;
          center?: [number, number];
        }>;
      };
      const features = data.features ?? [];
      const places: NearbyPlace[] = features
        .map((f) => {
          if (!f.center || f.center.length !== 2) return null;
          const [lngF, latF] = f.center;
          return {
            id: f.id ?? `mapbox.${latF},${lngF}`,
            name: f.text ?? 'Nearby place',
            lat: latF,
            lng: lngF,
          };
        })
        .filter(Boolean) as NearbyPlace[];

      if (places.length > 0) {
        return NextResponse.json({ places });
      }
    } catch (e) {
      logger.error('Places nearby Mapbox request failed', { error: String(e) });
    }
  }

  return NextResponse.json({ places: [] });
}

export interface NearbyPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

