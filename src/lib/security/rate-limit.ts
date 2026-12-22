export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

export const AUTH_SIGNIN_LIMIT: RateLimitConfig = {
  windowMs: 5 * 60 * 1000, // 5 minutes
  maxRequests: 8,
};

export const AUTH_SIGNUP_LIMIT: RateLimitConfig = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5,
};

export const AUTH_OAUTH_LIMIT: RateLimitConfig = {
  windowMs: 5 * 60 * 1000, // 5 minutes
  maxRequests: 12,
};

export const API_MUTATION_LIMIT: RateLimitConfig = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 30,
};

const MAX_BUCKETS = 5000;

/**
 * In-memory sliding-window rate limiter keyed by scope + client identifier.
 * Keeps memory bounded and supports deterministic testing via injectable clock/store.
 */
export class SlidingWindowRateLimiter {
  private readonly store = new Map<string, BucketEntry>();

  check(key: string, config: RateLimitConfig, nowMs: number = Date.now()): RateLimitResult {
    const windowStart = nowMs - config.windowMs;
    const existing = this.store.get(key);
    const active = existing ? existing.timestamps.filter((ts) => ts > windowStart) : [];

    if (active.length >= config.maxRequests) {
      const oldestActive = active[0] ?? nowMs;
      const retryAfterMs = Math.max(1000, oldestActive + config.windowMs - nowMs);
      this.store.set(key, { timestamps: active });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    active.push(nowMs);
    this.store.set(key, { timestamps: active });

    if (this.store.size > MAX_BUCKETS) {
      this.prune(nowMs, config.windowMs);
    }

    return {
      allowed: true,
      remaining: Math.max(0, config.maxRequests - active.length),
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.store.clear();
  }

  private prune(nowMs: number, windowMs: number): void {
    const cutoff = nowMs - windowMs;
    for (const [key, entry] of this.store.entries()) {
      const latest = entry.timestamps[entry.timestamps.length - 1] ?? 0;
      if (latest <= cutoff) {
        this.store.delete(key);
      }
    }
  }
}

export const globalRateLimiter = new SlidingWindowRateLimiter();

/**
 * Extracts a normalized client identifier from incoming request headers.
 */
export function extractClientIp(headerSource: Pick<Headers, "get">): string {
  const forwardedFor = headerSource.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }

  const realIp = headerSource.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);

  return "local-client";
}
