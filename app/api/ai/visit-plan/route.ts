import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { chat, extractJsonFromResponse } from '@/lib/deepseek';
import { checkRateLimit } from '@/lib/cache';
import { logger } from '@/lib/logger';

const inputSchema = z.object({
  place_name: z.string(),
  user_lat: z.number(),
  user_lng: z.number(),
  preferred_date: z.string(),
  preferred_time: z.string().optional().nullable(),
  place_lat: z.number().optional(),
  place_lng: z.number().optional(),
});

const RATE_LIMIT = 5;
const RATE_WINDOW = 60;

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? request.headers.get('x-real-ip') ?? 'anonymous';
    const { ok } = await checkRateLimit(`plan:${ip}`, RATE_LIMIT, RATE_WINDOW);
    if (!ok) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const body = await request.json();
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
    }

    const { place_name, user_lat, user_lng, preferred_date, preferred_time, place_lat, place_lng } =
      parsed.data;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const currentTime = now.toISOString().slice(11, 16); // HH:MM

    const systemPrompt = `You are a travel planner for tourists. Given a user's location and a destination, suggest the optimal departure time, arrival time, visit duration, and best-experience window while avoiding heavy crowds. Always respond with valid JSON only. No markdown, no code fences.`;
    const userPrompt = `User is at (${user_lat}, ${user_lng}). They want to visit "${place_name}" on ${preferred_date}${
      preferred_time ? ` at around ${preferred_time}` : ''
    }. ${
      place_lat != null && place_lng != null ? `Destination coordinates: ${place_lat}, ${place_lng}.` : ''
    }

Current planner time (approx): ${currentTime} on ${todayStr}.

Rules:
- If preferred_date equals ${todayStr}, DO NOT recommend any departure or arrival time earlier than ${currentTime}.
- Shift the recommended_departure_time so it is after both the current time and the preferred_time (if provided).
- If preferred_time is provided (any date), center the visit window around that time and keep the best_experience_window_start and end close to it, avoiding peak-crowd ranges when possible.
- If the user only gives a date, choose a low-crowd morning or late-afternoon window by default.

Return ONLY this JSON:
{
  "recommended_departure_time": "08:30",
  "recommended_arrival_time": "09:15",
  "estimated_travel_minutes": 45,
  "recommended_duration_minutes": 120,
  "best_experience_window_start": "09:00",
  "best_experience_window_end": "11:00",
  "tips": ["Tip 1", "Tip 2"]
}`;

    const raw = await chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    const jsonStr = extractJsonFromResponse(raw);
    let result: VisitPlanResponse;
    try {
      const o = JSON.parse(jsonStr) as Record<string, unknown>;
      result = {
        recommended_departure_time: String(o.recommended_departure_time ?? '09:00'),
        recommended_arrival_time: String(o.recommended_arrival_time ?? '09:45'),
        estimated_travel_minutes: Number(o.estimated_travel_minutes) ?? 45,
        recommended_duration_minutes: Number(o.recommended_duration_minutes) ?? 120,
        best_experience_window_start: String(o.best_experience_window_start ?? '09:00'),
        best_experience_window_end: String(o.best_experience_window_end ?? '11:00'),
        tips: Array.isArray(o.tips) ? (o.tips as string[]).slice(0, 5) : ['Visit early to avoid crowds.', 'Check weather before leaving.'],
      };
    } catch (e) {
      logger.error('Failed to parse visit plan response', { raw: jsonStr.slice(0, 300) });
      result = {
        recommended_departure_time: '08:30',
        recommended_arrival_time: '09:15',
        estimated_travel_minutes: 45,
        recommended_duration_minutes: 120,
        best_experience_window_start: '09:00',
        best_experience_window_end: '11:00',
        tips: ['Visit early to avoid crowds.', 'Check weather before leaving.'],
      };
    }

    return NextResponse.json(result);
  } catch (err) {
    logger.error('Visit plan API failed', { error: String(err) });
    return NextResponse.json({ error: 'Failed to generate plan' }, { status: 500 });
  }
}

export interface VisitPlanResponse {
  recommended_departure_time: string;
  recommended_arrival_time: string;
  estimated_travel_minutes: number;
  recommended_duration_minutes: number;
  best_experience_window_start: string;
  best_experience_window_end: string;
  tips: string[];
}
