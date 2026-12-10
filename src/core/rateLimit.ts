export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

interface Bucket {
  start: number;
  count: number;
}

/**
 * Per-key fixed-window limiter held in memory. On serverless each warm instance keeps its own
 * counters, so this is a best-effort shield on top of the platform's own DDoS protection.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    private readonly limit: number,
    private readonly windowMs = 60_000,
    private readonly now: () => number = Date.now,
  ) {}

  check(key: string): RateLimitResult {
    const t = this.now();
    let b = this.buckets.get(key);
    if (!b || t - b.start >= this.windowMs) {
      b = { start: t, count: 0 };
      this.buckets.set(key, b);
    }
    b.count++;
    if (this.buckets.size > 5000) {
      for (const [k, v] of this.buckets) if (t - v.start >= this.windowMs) this.buckets.delete(k);
    }
    return {
      allowed: b.count <= this.limit,
      limit: this.limit,
      remaining: Math.max(0, this.limit - b.count),
      retryAfterSec: Math.max(1, Math.ceil((b.start + this.windowMs - t) / 1000)),
    };
  }
}

export function rateLimitHeaders(r: RateLimitResult): Record<string, string> {
  const h: Record<string, string> = {
    "X-RateLimit-Limit": String(r.limit),
    "X-RateLimit-Remaining": String(r.remaining),
  };
  if (!r.allowed) h["Retry-After"] = String(r.retryAfterSec);
  return h;
}
