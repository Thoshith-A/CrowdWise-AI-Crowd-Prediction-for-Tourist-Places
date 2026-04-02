import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { chat, extractJsonFromResponse } from '@/lib/deepseek';
import { getCached, setCached, checkRateLimit } from '@/lib/cache';
import { logger } from '@/lib/logger';

const inputSchema = z.object({
  place_id: z.string(),
  place_name: z.string(),
  lat: z.number(),
  lng: z.number(),
  category: z.string().optional().default('attraction'),
  weather: z
    .object({
      condition: z.string(),
      temp_c: z.number(),
    })
    .optional()
    .default({ condition: 'unknown', temp_c: 20 }),
  target_date: z.string(),
  target_hour: z.number().min(0).max(23),
  day_of_week: z.string(),
});

const CACHE_TTL = 30 * 60;
const RATE_LIMIT = 5;
const RATE_WINDOW = 60;

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? request.headers.get('x-real-ip') ?? 'anonymous';
    const { ok, remaining } = await checkRateLimit(ip, RATE_LIMIT, RATE_WINDOW);
    if (!ok) {
      return NextResponse.json(
        { error: 'Too many requests. Try again in a minute.' },
        { status: 429, headers: { 'X-RateLimit-Remaining': '0' } }
      );
    }

    const body = await request.json();
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { place_id, place_name, lat, lng, category, weather, target_date, target_hour, day_of_week } = parsed.data;
    const cacheKey = `crowd:${place_id}:${target_date}:${target_hour}`;
    const cached = await getCached<CrowdPredictionResponse>(cacheKey);
    if (cached) {
      return NextResponse.json(cached, {
        headers: { 'X-RateLimit-Remaining': String(remaining), 'X-Cache': 'HIT' },
      });
    }

    const systemPrompt = `You are an expert crowd analyst for tourist destinations worldwide. You have deep knowledge of visitor patterns, seasonal trends, local holidays, and event calendars. Always respond with valid JSON only. No markdown, no code fences.`;
    const userPrompt = `Predict crowd levels for ${place_name} (${category}) on ${day_of_week} at ${target_hour}:00. Weather: ${weather.condition}, ${weather.temp_c}°C. Date: ${target_date}. Coordinates: ${lat}, ${lng}.

Return ONLY this JSON (no other text):
{
  "crowd_score": <0-100>,
  "crowd_label": "<Low|Moderate|High|Very High|Extreme>",
  "predicted_wait_minutes": <number>,
  "confidence": <0-100>,
  "hourly_forecast": [{"hour": 0, "score": 0}, {"hour": 1, "score": 0}, ... for 0-23],
  "weekly_pattern": [{"day": "Mon", "score": 0}, {"day": "Tue", "score": 0}, ... "Sun"],
  "best_times_today": ["09:00-11:00", "14:00-16:00"],
  "reasoning": "<2 sentence explanation>"
}`;

    const raw = await chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    const jsonStr = extractJsonFromResponse(raw);
    let result: CrowdPredictionResponse;
    try {
      const parsedJson = JSON.parse(jsonStr) as unknown;
      result = normalizeCrowdResponse(parsedJson, target_hour);
    } catch (e) {
      logger.error('Failed to parse DeepSeek crowd response', { raw: jsonStr.slice(0, 500) });
      result = getFallbackCrowdResponse(place_name, target_hour, day_of_week);
    }

    await setCached(cacheKey, result, CACHE_TTL);
    return NextResponse.json(result, {
      headers: { 'X-RateLimit-Remaining': String(remaining), 'X-Cache': 'MISS' },
    });
  } catch (err) {
    logger.error('Crowd prediction failed', { error: String(err) });
    const fallback = getFallbackCrowdResponse(
      'Unknown',
      new Date().getHours(),
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()]
    );
    return NextResponse.json(fallback, { status: 200 });
  }
}

export interface HourlyItem {
  hour: number;
  score: number;
}

export interface WeeklyItem {
  day: string;
  score: number;
}

export interface CrowdPredictionResponse {
  crowd_score: number;
  crowd_label: string;
  predicted_wait_minutes: number;
  confidence: number;
  hourly_forecast: HourlyItem[];
  weekly_pattern: WeeklyItem[];
  best_times_today: string[];
  reasoning: string;
}

function normalizeCrowdResponse(raw: unknown, targetHour: number): CrowdPredictionResponse {
  const o = raw as Record<string, unknown>;
  const clamp = (n: unknown, min: number, max: number) =>
    Math.min(max, Math.max(min, Number(n) || 0));
  const crowd_score = clamp(o.crowd_score, 0, 100);
  const confidence = clamp(o.confidence, 0, 100);
  const predicted_wait_minutes = Math.max(0, Math.floor(Number(o.predicted_wait_minutes) || 0));
  const crowd_label = String(o.crowd_label || 'Moderate').replace(/^["']|["']$/g, '');
  const reasoning = String(o.reasoning || '').replace(/^["']|["']$/g, '');

  let hourly_forecast = (o.hourly_forecast as HourlyItem[] | undefined) ?? [];
  if (!Array.isArray(hourly_forecast) || hourly_forecast.length < 24) {
    hourly_forecast = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      score: clamp(
        hourly_forecast?.find((h: HourlyItem) => Number(h.hour) === i)?.score,
        0,
        100
      ) || (i >= 9 && i <= 18 ? 50 + (i - 12) * 5 : 30),
    }));
  }
  hourly_forecast = hourly_forecast.slice(0, 24).map((h) => ({
    hour: Number((h as HourlyItem).hour),
    score: clamp((h as HourlyItem).score, 0, 100),
  }));

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  let weekly_pattern = (o.weekly_pattern as WeeklyItem[] | undefined) ?? [];
  if (!Array.isArray(weekly_pattern) || weekly_pattern.length < 7) {
    weekly_pattern = days.map((day, i) => ({
      day,
      score: weekly_pattern?.find((w: WeeklyItem) => w.day === day)?.score ?? (i >= 5 ? 70 : 50),
    }));
  }
  weekly_pattern = days.map((d) => {
    const found = weekly_pattern.find((w: WeeklyItem) => String(w.day).startsWith(d.slice(0, 2)) || w.day === d);
    return { day: d, score: clamp(found?.score, 0, 100) };
  });

  let best_times_today = (o.best_times_today as string[] | undefined) ?? [];
  if (!Array.isArray(best_times_today)) best_times_today = [];
  best_times_today = best_times_today.filter((t) => typeof t === 'string').slice(0, 5);

  return {
    crowd_score,
    crowd_label,
    predicted_wait_minutes,
    confidence,
    hourly_forecast,
    weekly_pattern,
    best_times_today,
    reasoning,
  };
}

function getFallbackCrowdResponse(placeName: string, targetHour: number, dayOfWeek: string): CrowdPredictionResponse {
  const isWeekend = ['Sat', 'Sun'].includes(dayOfWeek);
  const peak = targetHour >= 10 && targetHour <= 18;
  const base = isWeekend ? 55 : 40;
  const score = peak ? base + 25 : base;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return {
    crowd_score: Math.min(95, score),
    crowd_label: score <= 35 ? 'Low' : score <= 55 ? 'Moderate' : score <= 75 ? 'High' : 'Very High',
    predicted_wait_minutes: Math.round(score * 0.5),
    confidence: 60,
    hourly_forecast: Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      score: (i >= 9 && i <= 18 ? 55 + (i - 12) * 3 : 35) + (isWeekend ? 15 : 0),
    })),
    weekly_pattern: days.map((d, i) => ({ day: d, score: i >= 5 ? 65 : 45 })),
    best_times_today: ['08:00-10:00', '14:00-16:00'],
    reasoning: `Pattern-based estimate for ${placeName} (${dayOfWeek}). AI prediction temporarily unavailable.`,
  };
}
