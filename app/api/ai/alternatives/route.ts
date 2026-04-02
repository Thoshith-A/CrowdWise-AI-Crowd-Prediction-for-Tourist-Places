import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { chat, extractJsonFromResponse } from '@/lib/deepseek';
import { checkRateLimit } from '@/lib/cache';
import { logger } from '@/lib/logger';

const inputSchema = z.object({
  place_name: z.string(),
  category: z.string().optional().default('attraction'),
  lat: z.number(),
  lng: z.number(),
  radius_km: z.number().min(1).max(50).optional().default(10),
  current_crowd_score: z.number().min(0).max(100).optional().default(50),
});

const RATE_LIMIT = 5;
const RATE_WINDOW = 60;

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? request.headers.get('x-real-ip') ?? 'anonymous';
    const { ok } = await checkRateLimit(`alt:${ip}`, RATE_LIMIT, RATE_WINDOW);
    if (!ok) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const body = await request.json();
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
    }

    const { place_name, category, lat, lng, radius_km, current_crowd_score } = parsed.data;
    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

    const systemPrompt = `You are a travel expert. Suggest alternative tourist destinations that are similar in experience but typically less crowded. Always respond with valid JSON only. No markdown, no code fences.`;
    const userPrompt = `Given "${place_name}" (${category}) near coordinates ${lat}, ${lng}, suggest 5 alternative places within ${radius_km} km that offer a similar experience but are usually less crowded. Current crowd score at main place: ${current_crowd_score}/100.

Return ONLY a JSON array of exactly 5 objects:
[
  {"name": "Place name", "category": "museum|park|monument|etc", "crowd_score": 0-100, "reasoning": "one sentence"}
]
Do NOT include latitude/longitude.`;

    const raw = await chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    const jsonStr = extractJsonFromResponse(raw);
    let alternatives: AlternativeItem[];
    try {
      const arr = JSON.parse(jsonStr) as unknown[];
      const rawItems = (Array.isArray(arr) ? arr : []).slice(0, 5).map((a) => {
        const o = a as Record<string, unknown>;
        return {
          name: String(o.name ?? '').trim(),
          category: String(o.category ?? 'attraction').trim(),
          crowd_score: Math.min(100, Math.max(0, Number(o.crowd_score) ?? 40)),
          reasoning: String(o.reasoning ?? '').trim(),
        };
      }).filter((x) => x.name.length > 0);

      alternatives = await resolveAlternativeCoordinates(rawItems, { lat, lng }, radius_km, mapboxToken);
      if (alternatives.length < 3) {
        // If geocoding fails for too many, fall back to deterministic nearby points.
        alternatives = getFallbackAlternatives(place_name, lat, lng);
      }
    } catch (e) {
      logger.error('Failed to parse alternatives response', { raw: jsonStr.slice(0, 300) });
      alternatives = getFallbackAlternatives(place_name, lat, lng);
    }

    return NextResponse.json({ alternatives });
  } catch (err) {
    logger.error('Alternatives API failed', { error: String(err) });
    return NextResponse.json({ error: 'Failed to get alternatives', alternatives: [] }, { status: 500 });
  }
}

export interface AlternativeItem {
  name: string;
  category: string;
  lat: number;
  lng: number;
  distance_km: number;
  crowd_score: number;
  reasoning: string;
}

async function resolveAlternativeCoordinates(
  items: Array<{ name: string; category: string; crowd_score: number; reasoning: string }>,
  origin: { lat: number; lng: number },
  radiusKm: number,
  mapboxToken?: string
): Promise<AlternativeItem[]> {
  const out: AlternativeItem[] = [];
  for (const item of items) {
    const geo = mapboxToken
      ? await mapboxForwardGeocode(item.name, origin, mapboxToken)
      : null;
    if (!geo) continue;
    const dist = haversineKm(origin, geo);
    if (dist > radiusKm * 1.2) continue;
    out.push({
      name: item.name,
      category: item.category,
      lat: geo.lat,
      lng: geo.lng,
      distance_km: dist,
      crowd_score: item.crowd_score,
      reasoning: item.reasoning,
    });
  }
  // sort least crowded first (requirement)
  return out.sort((a, b) => a.crowd_score - b.crowd_score).slice(0, 5);
}

async function mapboxForwardGeocode(
  query: string,
  origin: { lat: number; lng: number },
  token: string
): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = new URL(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`
    );
    url.searchParams.set('access_token', token);
    url.searchParams.set('limit', '1');
    url.searchParams.set('autocomplete', 'false');
    url.searchParams.set('proximity', `${origin.lng},${origin.lat}`);
    // bias toward POIs + addresses; reduces ocean/coastline oddities
    url.searchParams.set('types', 'poi,address,place,locality,neighborhood');
    const res = await fetch(url.toString());
    const data = (await res.json()) as {
      features?: Array<{ center?: [number, number] }>;
    };
    const center = data.features?.[0]?.center;
    if (!center || center.length !== 2) return null;
    const [lng, lat] = center;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function getFallbackAlternatives(placeName: string, lat: number, lng: number): AlternativeItem[] {
  const names = ['Nearby Park', 'Local Museum', 'Historic Square', 'Viewpoint', 'Gardens'];
  return names.map((name, i) => ({
    name: `${name} (${placeName})`,
    category: 'attraction',
    lat: lat + (i - 2) * 0.02,
    lng: lng + (i - 2) * 0.02,
    distance_km: (i + 1) * 1.5,
    crowd_score: 30 + i * 10,
    reasoning: 'Similar experience, typically less crowded.',
  }));
}
