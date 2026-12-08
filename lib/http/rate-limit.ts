import { RateLimitError } from "./errors";

interface RateLimitBucket {
  timestamps: number[];
}

const globalRateStore = globalThis as unknown as {
  __unimarketRateLimits?: Map<string, RateLimitBucket>;
};

const buckets = globalRateStore.__unimarketRateLimits ?? new Map<string, RateLimitBucket>();
if (!globalRateStore.__unimarketRateLimits) {
  globalRateStore.__unimarketRateLimits = buckets;
}

export interface RateLimitOptions {
  /** Logical route or action identifier (e.g. "auth:login") */
  namespace: string;
  /** Maximum allowed requests inside `windowMs` */
  maxRequests: number;
  /** Sliding time window in milliseconds */
  windowMs: number;
}

/**
 * Extracts a best-effort client identifier from standard proxy headers.
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

/**
 * Enforces an in-memory sliding-window rate limit per client IP and namespace.
 * Throws `RateLimitError` when the threshold is exceeded.
 */
export function enforceRateLimit(req: Request, options: RateLimitOptions, subject?: string): void {
  const ip = getClientIp(req);
  const key = subject ? `${options.namespace}:${ip}:${subject}` : `${options.namespace}:${ip}`;
  const now = Date.now();
  const windowStart = now - options.windowMs;

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > windowStart);

  if (bucket.timestamps.length >= options.maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
    buckets.set(key, bucket);
    throw new RateLimitError(retryAfterSeconds);
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  // Periodic lightweight cleanup to keep memory bounded
  if (buckets.size > 5000) {
    for (const [entryKey, entry] of buckets.entries()) {
      const valid = entry.timestamps.filter((ts) => ts > windowStart);
      if (valid.length === 0) {
        buckets.delete(entryKey);
      } else {
        entry.timestamps = valid;
      }
    }
  }
}
