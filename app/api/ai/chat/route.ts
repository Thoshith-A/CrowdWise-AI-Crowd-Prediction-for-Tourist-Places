import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { chat, extractJsonFromResponse } from '@/lib/deepseek';
import { checkRateLimit } from '@/lib/cache';
import { logger } from '@/lib/logger';

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

const LanguageSchema = z.object({
  code: z.string().min(2).max(16),
  name: z.string().min(1).max(64),
});

const PageContextSchema = z.object({
  page: z.enum(['home', 'place', 'other']),
  placeName: z.string().optional(),
  placeId: z.string().optional(),
  crowdScore: z.number().min(0).max(100).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

const LocationSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  city: z.string().optional(),
});

const InputSchema = z.object({
  messages: z.array(MessageSchema).min(1).max(10),
  language: LanguageSchema,
  pageContext: PageContextSchema,
  userLocation: LocationSchema.optional(),
});

export type ChatApiInput = z.infer<typeof InputSchema>;

export type ChatApiResponse = {
  message: string;
  type: 'text' | 'day_plan' | 'places_carousel' | 'crowd_chart' | 'quick_replies' | 'error';
  data?: unknown;
  suggestions?: string[];
};

const RATE_LIMIT = 10;
const RATE_WINDOW_SECONDS = 60;

type DayPlanPayload = {
  type: 'day_plan';
  place: string;
  sections: Array<{
    time: string;
    activity: string;
    tip?: string;
    crowd?: string;
  }>;
  least_crowd_windows?: string[];
  meals?: string[];
  transport?: string;
  total_duration?: string;
};

type NormalizeOptions = {
  wantsPlan: boolean;
  placeName?: string;
};

function detectPlanIntent(text: string): boolean {
  return /(plan|itinerary|schedule|least\s*crowd|best\s*time|crowd\s*time|suggest|recommend|day\s*trip|full\s*day)/i.test(
    text
  );
}

function buildFallbackDayPlan(placeName?: string): DayPlanPayload {
  const place = placeName?.trim() || 'your selected destination';
  return {
    type: 'day_plan',
    place,
    least_crowd_windows: ['07:00 - 09:00', '13:30 - 15:30', '20:00 - 21:30'],
    sections: [
      {
        time: '07:30 - 09:30',
        activity: `Arrive early at ${place} and cover top spots first.`,
        tip: 'Book tickets online and use the first entry slot.',
        crowd: 'Low',
      },
      {
        time: '10:00 - 13:00',
        activity: 'Visit indoor museums or shaded areas while crowds rise.',
        tip: 'Keep lunch flexible to avoid queue peaks.',
        crowd: 'Medium',
      },
      {
        time: '14:00 - 16:00',
        activity: 'Use a lower-crowd window for secondary attractions nearby.',
        tip: 'Great time for photos and short local walks.',
        crowd: 'Low',
      },
      {
        time: '17:00 - 20:00',
        activity: 'Return to prime viewpoints close to sunset.',
        tip: 'Pre-book transport for the evening rush.',
        crowd: 'Medium',
      },
    ],
    meals: ['Quick breakfast before entry', 'Lunch around 13:00', 'Dinner after 20:00'],
    transport: 'Use metro or app-cab; avoid private car near evening peak.',
    total_duration: 'Full day',
  };
}

function normalizeDayPlanData(rawData: unknown, placeName?: string): DayPlanPayload {
  const fallback = buildFallbackDayPlan(placeName);
  if (!rawData || typeof rawData !== 'object') return fallback;

  const data = rawData as Record<string, unknown>;
  const place = typeof data.place === 'string' && data.place.trim() ? data.place.trim() : fallback.place;

  const sections = Array.isArray(data.sections)
    ? data.sections
        .map((item) => {
          if (!item || typeof item !== 'object') return null;
          const row = item as Record<string, unknown>;
          const time = typeof row.time === 'string' ? row.time.trim() : '';
          const activity = typeof row.activity === 'string' ? row.activity.trim() : '';
          if (!time || !activity) return null;
          return {
            time,
            activity,
            tip: typeof row.tip === 'string' ? row.tip : undefined,
            crowd: typeof row.crowd === 'string' ? row.crowd : undefined,
          };
        })
        .filter(
          (
            section
          ): section is { time: string; activity: string; tip?: string; crowd?: string } =>
            Boolean(section)
        )
        .slice(0, 8)
    : [];

  const leastCrowdWindows = Array.isArray(data.least_crowd_windows)
    ? data.least_crowd_windows
        .filter((slot): slot is string => typeof slot === 'string' && slot.trim().length > 0)
        .slice(0, 6)
    : [];

  const meals = Array.isArray(data.meals)
    ? data.meals.filter((meal): meal is string => typeof meal === 'string' && meal.trim().length > 0).slice(0, 6)
    : undefined;

  return {
    type: 'day_plan',
    place,
    sections: sections.length > 0 ? sections : fallback.sections,
    least_crowd_windows:
      leastCrowdWindows.length > 0 ? leastCrowdWindows : fallback.least_crowd_windows,
    meals,
    transport: typeof data.transport === 'string' ? data.transport : fallback.transport,
    total_duration:
      typeof data.total_duration === 'string' ? data.total_duration : fallback.total_duration,
  };
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      'anonymous';
    const { ok, remaining } = await checkRateLimit(ip, RATE_LIMIT, RATE_WINDOW_SECONDS);
    if (!ok) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again in a minute.' },
        { status: 429, headers: { 'X-RateLimit-Remaining': '0' } }
      );
    }

    const json = (await req.json()) as unknown;
    const parsed = InputSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { messages, language, pageContext, userLocation } = parsed.data;
    const latestUserMessage =
      [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    const wantsPlan = detectPlanIntent(latestUserMessage);

    const now = new Date();
    const systemPrompt = `
You are WISA (Wise Intelligent Scout Assistant), the AI travel companion for CrowdWise — a platform that predicts crowd levels at tourist destinations.

Current context:
- User's language: ${language.name} (${language.code})
- Current page: ${pageContext.page}${
      pageContext.placeName ? ` (Viewing ${pageContext.placeName} dashboard)` : ''
    }
- Current place being viewed: ${pageContext.placeName ?? 'unknown'}
- Current crowd score: ${
      pageContext.crowdScore != null ? `${pageContext.crowdScore}/100` : 'unknown'
    }
- Coordinates: ${
      pageContext.lat != null && pageContext.lng != null
        ? `${pageContext.lat}, ${pageContext.lng}`
        : 'unknown'
    }
- Current time: ${now.toISOString()}
- User location: ${
      userLocation
        ? `${userLocation.lat}, ${userLocation.lng}${userLocation.city ? ` (${userLocation.city})` : ''}`
        : 'unknown'
    }

ALWAYS respond in ${language.name}.
Keep responses concise (max 3-4 sentences for simple answers, structured lists for plans).
Be warm, knowledgeable, and slightly witty like a seasoned travel guide.
For day plans, always include: morning / afternoon / evening sections with times, crowd tips, meal suggestions, and transport advice.
If user asks for itinerary/day plan/suggestions/least crowd time, you MUST:
- set "type" to "day_plan"
- include "data" with keys: type, place, sections, least_crowd_windows, meals, transport, total_duration
- ensure least_crowd_windows has at least 3 concrete time windows
- include 3-5 actionable suggestions in "suggestions"
For CrowdWise questions, explain features accurately.
Never make up crowd data — reference the platform's predictions when provided.

You must respond with a single JSON object, no markdown, no comments, no code fences.
The shape MUST be:
{
  "message": "string - natural language reply in ${language.name}",
  "type": "text" | "day_plan" | "places_carousel" | "crowd_chart" | "quick_replies" | "error",
  "data": any,        // structured payload depending on type
  "suggestions": string[] // optional follow-up suggestions in ${language.name}
}
`.trim();

    const deepseekMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const raw = await chat(deepseekMessages, { temperature: 0.5, max_tokens: 1300 });
    const jsonStr = extractJsonFromResponse(raw);

    let result: ChatApiResponse;
    try {
      const parsedJson = JSON.parse(jsonStr) as Partial<ChatApiResponse>;
      result = normalizeChatResponse(parsedJson, {
        wantsPlan,
        placeName: pageContext.placeName,
      });
    } catch {
      logger.error('Failed to parse DeepSeek WISA chat response', {
        raw: jsonStr.slice(0, 500),
      });
      if (wantsPlan) {
        const fallbackPlan = buildFallbackDayPlan(pageContext.placeName);
        result = {
          message:
            'Here is a complete day plan with least-crowd windows and practical suggestions.',
          type: 'day_plan',
          data: fallbackPlan,
          suggestions: [
            'Refine this for family with kids',
            'Add budget food and transport options',
            'Show rain-friendly backup plan',
          ],
        };
      } else {
        result = {
          message:
            'Sorry, I had trouble processing that. Please ask again and I will help with your plan.',
          type: 'error',
          suggestions: [
            'Plan my full day with least crowd times',
            'Suggest nearby low-crowd alternatives',
            'Best time to visit this place today',
          ],
        };
      }
    }

    return NextResponse.json(result, {
      headers: {
        'X-RateLimit-Remaining': String(remaining),
      },
    });
  } catch (err) {
    logger.error('WISA chat failed', { error: String(err) });
    const fallback: ChatApiResponse = {
      message:
        'I ran into a technical issue while thinking about your question. Please try again in a moment or rephrase what you asked.',
      type: 'error',
      suggestions: ['Explain CrowdWise features', 'Plan my day at a famous place', 'Suggest less-crowded alternatives nearby'],
    };
    return NextResponse.json(fallback, { status: 200 });
  }
}

function normalizeChatResponse(
  raw: Partial<ChatApiResponse>,
  options: NormalizeOptions
): ChatApiResponse {
  const message =
    (typeof raw.message === 'string' && raw.message.trim().length > 0
      ? raw.message.trim()
      : 'I can help with a complete day plan, suggestions, and least-crowd timings. Please ask again.') ??
    '';

  const allowedTypes: ChatApiResponse['type'][] = [
    'text',
    'day_plan',
    'places_carousel',
    'crowd_chart',
    'quick_replies',
    'error',
  ];
  const rawType = (raw.type as string) || 'text';
  let type = (allowedTypes.includes(rawType as any) ? rawType : 'text') as ChatApiResponse['type'];
  let data = raw.data;

  let suggestions =
    Array.isArray(raw.suggestions) && raw.suggestions.length > 0
      ? raw.suggestions.filter((s): s is string => typeof s === 'string').slice(0, 6)
      : undefined;

  if (type === 'day_plan' || options.wantsPlan) {
    type = 'day_plan';
    data = normalizeDayPlanData(raw.data, options.placeName);
    if (!suggestions || suggestions.length === 0) {
      const place = options.placeName?.trim() || 'this place';
      suggestions = [
        `Optimize this plan for ${place}`,
        'Give me kid-friendly alternatives',
        'Show transport plan with least waiting time',
      ];
    }
  }

  if (!suggestions || suggestions.length === 0) {
    suggestions = [
      'Plan my full day with least crowd times',
      'Suggest less-crowded alternatives nearby',
      'What is the best hour to visit?',
    ];
  }

  return {
    message,
    type,
    data,
    suggestions,
  };
}

