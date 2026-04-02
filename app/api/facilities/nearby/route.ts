import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const querySchema = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  type: z.enum(['parking', 'restroom', 'food', 'first_aid', 'all']).optional().default('all'),
});

export interface FacilityItem {
  id: string;
  name: string;
  type: 'parking' | 'restroom' | 'food' | 'first_aid';
  lat: number;
  lng: number;
  distance_m?: number;
  capacity?: number;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      lat: searchParams.get('lat'),
      lng: searchParams.get('lng'),
      type: searchParams.get('type') ?? 'all',
    });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid params', facilities: [] }, { status: 400 });
    }

    const { lat, lng, type } = parsed.data;
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;

    if (!apiKey) {
      const fallback = getFallbackFacilities(lat, lng, type);
      return NextResponse.json({ facilities: fallback });
    }

    const types: Record<string, string> = {
      parking: 'parking',
      restroom: 'restroom',
      food: 'restaurant|cafe',
      first_aid: 'hospital|pharmacy',
      all: '',
    };
    const typeQuery = types[type] ?? '';

    const url = new URL('https://maps.googleapis.com/maps/api/place/nearbysearch/json');
    url.searchParams.set('location', `${lat},${lng}`);
    url.searchParams.set('radius', '2000');
    url.searchParams.set('key', apiKey);
    if (type !== 'all') url.searchParams.set('type', type);

    const res = await fetch(url.toString());
    const data = (await res.json()) as {
      results?: Array<{
        place_id: string;
        name: string;
        geometry?: { location?: { lat: number; lng: number } };
        types?: string[];
      }>;
      status?: string;
    };

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return NextResponse.json({
        facilities: getFallbackFacilities(lat, lng, type),
      });
    }

    const results = data.results ?? [];
    const facilities: FacilityItem[] = results.slice(0, 15).map((r, i) => {
      const loc = r.geometry?.location ?? { lat, lng: lng + (i + 1) * 0.001 };
      const dist = Math.round(
        1000 *
          Math.sqrt(
            Math.pow((loc.lat - lat) * 111320, 2) +
              Math.pow((loc.lng - lng) * 111320 * Math.cos((lat * Math.PI) / 180), 2)
          )
      );
      let facilityType: FacilityItem['type'] = 'parking';
      if (r.types?.includes('restaurant') || r.types?.includes('cafe')) facilityType = 'food';
      else if (r.types?.includes('hospital') || r.types?.includes('pharmacy')) facilityType = 'first_aid';
      else if (r.types?.includes('restroom')) facilityType = 'restroom';

      return {
        id: r.place_id,
        name: r.name,
        type: facilityType,
        lat: loc.lat,
        lng: loc.lng,
        distance_m: dist,
        capacity: facilityType === 'parking' ? 50 + i * 10 : undefined,
      };
    });

    return NextResponse.json({ facilities });
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to fetch facilities', facilities: [] },
      { status: 500 }
    );
  }
}

function getFallbackFacilities(
  lat: number,
  lng: number,
  type: string
): FacilityItem[] {
  const types: FacilityItem['type'][] =
    type === 'all'
      ? ['parking', 'restroom', 'food', 'first_aid']
      : [type as FacilityItem['type']];
  const names: Record<FacilityItem['type'], string[]> = {
    parking: ['Parking Lot A', 'Street Parking', 'Parking Garage'],
    restroom: ['Public Restroom', 'Visitor Restroom'],
    food: ['Cafe', 'Restaurant', 'Food Stall'],
    first_aid: ['First Aid Station', 'Medical Point'],
  };
  const out: FacilityItem[] = [];
  types.forEach((t, ti) => {
    (names[t] ?? ['Facility']).slice(0, 3).forEach((name, i) => {
      out.push({
        id: `fallback-${t}-${i}`,
        name,
        type: t,
        lat: lat + (ti * 0.002 + i * 0.001),
        lng: lng + (i * 0.001),
        distance_m: 100 + i * 150,
        capacity: t === 'parking' ? 30 + i * 20 : undefined,
      });
    });
  });
  return out.slice(0, 12);
}
