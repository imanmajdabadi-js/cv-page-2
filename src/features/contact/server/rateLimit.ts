import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export interface RateLimitResult {
  ok: boolean;
  retryAfter?: number; // seconds
}

interface Rule {
  limit: number;
  windowMs: number;
}

export const IP_RULE: Rule = { limit: 5, windowMs: 10 * 60_000 };
export const GLOBAL_RULE: Rule = { limit: 50, windowMs: 24 * 60 * 60_000 };
export const GLOBAL_KEY = 'global';

const ruleFor = (key: string): Rule => (key === GLOBAL_KEY ? GLOBAL_RULE : IP_RULE);

// --- In-memory fallback: sliding window, best-effort per serverless instance. ---
const hits = new Map<string, number[]>();

function memoryCheck(key: string, rule: Rule, now = Date.now()): RateLimitResult {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < rule.windowMs);
  if (recent.length >= rule.limit) {
    hits.set(key, recent);
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil(((recent[0] ?? now) + rule.windowMs - now) / 1000)),
    };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true };
}

/** Test helper. */
export function resetRateLimit(): void {
  hits.clear();
  limiters.clear();
}

// --- Upstash (durable, shared across instances) when configured. ---
const limiters = new Map<string, Ratelimit>();

function upstashLimiter(rule: Rule): Ratelimit {
  const id = `${rule.limit}:${rule.windowMs}`;
  let rl = limiters.get(id);
  if (!rl) {
    rl = new Ratelimit({
      redis: new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL!,
        token: process.env.UPSTASH_REDIS_REST_TOKEN!,
      }),
      limiter: Ratelimit.slidingWindow(rule.limit, `${Math.round(rule.windowMs / 1000)} s`),
      prefix: 'contact',
    });
    limiters.set(id, rl);
  }
  return rl;
}

/**
 * Swappable limiter. Key `global` uses 50/day, anything else (an IP) 5 per 10 min.
 * On Upstash errors we fail open to the in-memory limiter rather than blocking real users.
 */
export async function checkRateLimit(key: string): Promise<RateLimitResult> {
  const rule = ruleFor(key);
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      const r = await upstashLimiter(rule).limit(key);
      return r.success
        ? { ok: true }
        : { ok: false, retryAfter: Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)) };
    } catch {
      // fall through to memory
    }
  }
  return memoryCheck(key, rule);
}
