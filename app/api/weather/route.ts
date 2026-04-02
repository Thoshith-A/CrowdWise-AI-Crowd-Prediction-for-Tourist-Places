import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getWeather } from '@/lib/weather';

const querySchema = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    lat: searchParams.get('lat'),
    lng: searchParams.get('lng'),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid lat/lng' }, { status: 400 });
  }
  const weather = await getWeather(parsed.data.lat, parsed.data.lng);
  return NextResponse.json(weather);
}
