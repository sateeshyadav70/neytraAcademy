import { Redis } from "@upstash/redis";
import { getEnv } from "../backend/config/env";

let client: Redis | undefined;

// Resolve credentials lazily so the standalone seed scripts can load dotenv first.
export function getUpstashRedis(): Redis | null {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = getEnv();
  if (!url || !token) return null;

  return (client ??= new Redis({
    url,
    token,
    cache: "no-store",
    retry: false,
    signal: () => AbortSignal.timeout(1500),
  }));
}
