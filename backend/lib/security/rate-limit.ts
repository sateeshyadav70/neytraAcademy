import { Ratelimit } from "@upstash/ratelimit";
import { getUpstashRedis } from "../../../lib/redis";
import { getEnv } from "@/config/env";
import { RateLimitError } from "@/lib/errors";
import { getRedisClient } from "@/lib/redis/client";
import { getClientIp } from "@/lib/utils";

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();
const MAX_MEMORY_BUCKETS = 5000;
const limiters = new Map<string, Ratelimit>();

function checkMemoryRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number,
): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
    for (const [k, v] of memoryBuckets.entries()) {
      if (v.resetAt <= now) {
        memoryBuckets.delete(k);
      }
    }
  }

  const existing = memoryBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    if (!existing && memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
      return { allowed: false, retryAfter: windowSeconds };
    }
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: windowSeconds };
  }

  existing.count += 1;
  const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return {
    allowed: existing.count <= maxRequests,
    retryAfter,
  };
}

export async function enforceRateLimit(
  request: Request,
  bucket: string,
  options?: { maxRequests?: number; windowSeconds?: number },
): Promise<void> {
  const env = getEnv();
  const windowSeconds = options?.windowSeconds ?? env.RATE_LIMIT_WINDOW_SECONDS;
  const maxRequests = options?.maxRequests ?? env.RATE_LIMIT_MAX_REQUESTS;
  const ip = getClientIp(request);
  const key = `${env.REDIS_KEY_PREFIX}:rl:${bucket}:${ip}`;

  try {
    const redis = getUpstashRedis();
    if (redis) {
      // Share a limiter per policy. The identifier isolates each route and IP.
      const policy = `${env.REDIS_KEY_PREFIX}:${maxRequests}:${windowSeconds}`;
      let limiter = limiters.get(policy);
      if (!limiter) {
        limiter = new Ratelimit({
          redis,
          prefix: `${env.REDIS_KEY_PREFIX}:rl`,
          limiter: Ratelimit.fixedWindow(maxRequests, `${windowSeconds} s`),
          ephemeralCache: false,
          // Let the Redis request timeout reject into the local fallback below.
          timeout: 0,
        });
        limiters.set(policy, limiter);
      }
      const { success, reset } = await limiter.limit(`${bucket}:${ip}`);
      if (!success) {
        throw new RateLimitError(
          "Too many requests. Please slow down and try again.",
          Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
        );
      }
      return;
    }

    const client = await getRedisClient();
    if (client) {
      const results = await client
        .multi()
        .incr(key)
        .expire(key, windowSeconds, "NX")
        .exec();
      const count = results?.[0]?.[1];
      if (typeof count !== "number" || results?.some(([error]) => error)) {
        throw new Error("Rate limit transaction failed");
      }
      if (count > maxRequests) {
        const ttl = await client.ttl(key);
        throw new RateLimitError(
          "Too many requests. Please slow down and try again.",
          ttl > 0 ? ttl : windowSeconds,
        );
      }
      return;
    }
  } catch (err) {
    if (err instanceof RateLimitError) {
      throw err;
    }
    // Fall through to bounded in-memory limiter if Redis fails.
  }

  const result = checkMemoryRateLimit(key, maxRequests, windowSeconds);
  if (!result.allowed) {
    throw new RateLimitError(
      "Too many requests. Please slow down and try again.",
      result.retryAfter,
    );
  }
}
