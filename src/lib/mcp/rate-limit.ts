/**
 * Best-effort rate limiting for authentication attempts and tool calls.
 *
 * One Node process serves the site, so a process-local window is enough to stop
 * password guessing and runaway agents. It is deliberately small: the point is
 * to make brute force impractical, not to build an accounting system.
 */

const buckets = new Map<string, number[]>();
const MAX_KEYS = 5000;

export interface RateLimitResult {
  ok: boolean;
  /** Seconds until the oldest hit leaves the window. */
  retryAfter: number;
}

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  const hits = (buckets.get(key) ?? []).filter((at) => now - at < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1000)) };
  }
  hits.push(now);
  buckets.set(key, hits);

  if (buckets.size > MAX_KEYS) {
    buckets.forEach((times, existing) => {
      if (times.every((at) => now - at >= windowMs)) buckets.delete(existing);
    });
  }

  return { ok: true, retryAfter: 0 };
}

/** Test hook: forget every window. */
export function resetRateLimits(): void {
  buckets.clear();
}
