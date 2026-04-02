import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase = url && key ? createClient(url, key) : null;

export async function getHistoricalCrowdData(
  _placeId: string,
  _date: string
): Promise<Array<{ hour: number; score: number }> | null> {
  if (!supabase) return null;
  // Optional: query a table like crowd_history(place_id, date, hour, score)
  return null;
}
