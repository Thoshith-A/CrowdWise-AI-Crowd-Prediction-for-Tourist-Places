import { Redis } from '@upstash/redis';

const memory = new Map<string, { value: unknown; expires: number }>();

function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

const redis = getRedis();

export async function getCached<T>(key: string): Promise<T | null> {
  if (redis) {
    try {
      const raw = await redis.get(key);
      if (raw != null) return (typeof raw === 'string' ? JSON.parse(raw) : raw) as T;
    } catch {
      // fall through to memory
    }
  }
  const entry = memory.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    memory.delete(key);
    return null;
  }
  return entry.value as T;
}

export async function setCached(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const expires = Date.now() + ttlSeconds * 1000;
  if (redis) {
    try {
      await redis.set(key, JSON.stringify(value), { ex: ttlSeconds });
    } catch {
      // fall through to memory
    }
  }
  memory.set(key, { value, expires });
}

export function rateLimitKey(identifier: string): string {
  return `ratelimit:${identifier}`;
}

export async function checkRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<{ ok: boolean; remaining: number }> {
  const key = rateLimitKey(identifier);
  if (redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, windowSeconds);
      if (count > limit) return { ok: false, remaining: 0 };
      return { ok: true, remaining: Math.max(0, limit - count) };
    } catch {
      return { ok: true, remaining: limit };
    }
  }
  return { ok: true, remaining: limit };
}
