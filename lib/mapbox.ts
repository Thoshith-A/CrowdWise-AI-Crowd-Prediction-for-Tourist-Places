export function getMapboxToken(): string {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) return '';
  return token;
}

export interface MapboxDirectionResult {
  durationMinutes: number;
  distanceKm: number;
  geometry?: unknown;
}

export async function getDirections(
  from: { lng: number; lat: number },
  to: { lng: number; lat: number }
): Promise<MapboxDirectionResult | null> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) return null;
  try {
    const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
    const res = await fetch(
      `https://api.mapbox.com/directions/v5/mapbox/driving/${coords}?access_token=${token}`
    );
    const data = (await res.json()) as {
      routes?: Array<{ duration?: number; distance?: number; geometry?: unknown }>;
    };
    const route = data.routes?.[0];
    if (!route) return null;
    return {
      durationMinutes: Math.round((route.duration ?? 0) / 60),
      distanceKm: (route.distance ?? 0) / 1000,
      geometry: route.geometry,
    };
  } catch {
    return null;
  }
}
