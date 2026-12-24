import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getEnv, resetEnvCacheForTests } from "@/config/env";
import { cacheService } from "@/lib/redis/cache";
import { checkRedisHealth } from "@/lib/redis/client";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getUpstashRedis } from "../../lib/redis";

beforeEach(() => {
  resetEnvCacheForTests();
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://cache.example.test");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-only");
  vi.stubEnv("REDIS_KEY_PREFIX", "unit");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetEnvCacheForTests();
});

it("keeps local TCP usable while a token is pending and requires a full pair in production", () => {
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  expect(getUpstashRedis()).toBeNull();
  resetEnvCacheForTests();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://example.test");
  vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/unit");
  vi.stubEnv("SESSION_SECRET", "x".repeat(40));
  vi.stubEnv("REDIS_URL", "");
  expect(getEnv).toThrow(/together/);
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-only");
  expect(getEnv().REDIS_URL).toBeUndefined();
});

it("uses the REST SDK for health, versioned cache entries and fixed-window limits", async () => {
  // Stub only the HTTP boundary so serialization and limiter scripts use the real SDKs.
  const commands: unknown[][] = [];
  const replies = ["PONG", "2", "OK", '{"count":7}', 3, [1, 1], [2, 1]];
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    const payload = JSON.parse(String(init.body));
    const pipeline = Array.isArray(payload[0]);
    const batch = pipeline ? payload : [payload];
    commands.push(...batch);
    const results = batch.map(() => ({ result: replies.shift() }));
    return Response.json(pipeline ? results : results[0]);
  }));

  expect(getUpstashRedis()).toBe(getUpstashRedis());
  expect((await checkRedisHealth()).status).toBe("up");
  const key = await cacheService.buildKey("topics", "topics:all");
  expect(key).toBe("unit:v2:topics:all");
  expect(await cacheService.set(key, { count: 7 }, 60)).toBe(true);
  expect(await cacheService.get(key)).toEqual({ count: 7 });
  await cacheService.invalidateNamespace("topics");
  expect(commands[2]).toEqual(["set", key, '{"count":7}', "ex", 60]);
  expect(commands[4]).toEqual(["incr", "unit:ns:topics"]);

  const request = new Request("http://localhost");
  const hit = () => enforceRateLimit(request, "test", { maxRequests: 1 });
  await hit();
  await expect(hit()).rejects.toMatchObject({ statusCode: 429 });
  expect(commands[5]).toContainEqual(expect.stringMatching(/^unit:rl:test:127\.0\.0\.1:/));
  expect(replies).toHaveLength(0);
});

it("falls back to the source and bounded memory limits on REST failure", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("unavailable")));
  const cached = await cacheService.getOrSet("tests", "tests:all", 10, async () => 42);
  expect(cached.value).toBe(42);
  const hit = () => enforceRateLimit(new Request("http://localhost"), "down", { maxRequests: 1 });
  await hit();
  await expect(hit()).rejects.toMatchObject({ statusCode: 429 });
  expect((await checkRedisHealth()).status).toBe("down");
});
