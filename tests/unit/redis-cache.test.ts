import { describe, expect, it } from "vitest";
import { CacheService, type RedisClientLike } from "@/lib/redis/cache";

function createInMemoryFakeRedis() {
  const store = new Map<string, { value: string; ttl: number }>();
  const ops: string[] = [];

  const client: RedisClientLike = {
    async get(key) {
      ops.push(`GET:${key}`);
      return store.get(key)?.value ?? null;
    },
    async set(key, value, _mode, ttl) {
      ops.push(`SET:${key}:EX:${ttl}`);
      store.set(key, { value, ttl });
      return "OK";
    },
    async del(...keys) {
      let deleted = 0;
      for (const k of keys) {
        ops.push(`DEL:${k}`);
        if (store.delete(k)) deleted += 1;
      }
      return deleted;
    },
    async incr(key) {
      ops.push(`INCR:${key}`);
      const current = Number.parseInt(store.get(key)?.value ?? "0", 10) || 0;
      const next = current + 1;
      store.set(key, { value: String(next), ttl: 0 });
      return next;
    },
  };

  return { client, store, ops };
}

describe("Unit: Redis CacheService (Cache-Aside, TTL, Namespace Invalidation & Fallback)", () => {
  it("handles cache miss, sets TTL, then returns cache hit", async () => {
    const fake = createInMemoryFakeRedis();
    const cache = new CacheService({
      keyPrefix: "testpx",
      clientProvider: async () => fake.client,
    });

    let dbCalls = 0;
    const first = await cache.getOrSet("categories", "categories:all", 3600, async () => {
      dbCalls += 1;
      return [{ slug: "arithmetic-aptitude" }];
    });
    expect(first.cacheStatus).toBe("miss");
    expect(dbCalls).toBe(1);

    const second = await cache.getOrSet("categories", "categories:all", 3600, async () => {
      dbCalls += 1;
      return [{ slug: "should-not-run" }];
    });
    expect(second.cacheStatus).toBe("hit");
    expect(second.value).toEqual([{ slug: "arithmetic-aptitude" }]);
    expect(dbCalls).toBe(1);

    const storedEntry = fake.store.get("testpx:v1:categories:all");
    expect(storedEntry?.ttl).toBe(3600);
  });

  it("invalidates namespaces in O(1) via INCR without KEYS or FLUSHALL", async () => {
    const fake = createInMemoryFakeRedis();
    const cache = new CacheService({
      keyPrefix: "testpx",
      clientProvider: async () => fake.client,
    });

    let version = 1;
    await cache.getOrSet("topics", "topics:all", 1800, async () => ({ v: version }));
    const hit = await cache.getOrSet("topics", "topics:all", 1800, async () => ({ v: 999 }));
    expect(hit.cacheStatus).toBe("hit");
    expect(hit.value).toEqual({ v: 1 });

    // The first write must immediately invalidate a cold namespace.
    await cache.invalidateNamespace("topics");
    version = 2;

    const afterInv = await cache.getOrSet("topics", "topics:all", 1800, async () => ({
      v: version,
    }));
    expect(afterInv.cacheStatus).toBe("miss");
    expect(afterInv.value).toEqual({ v: 2 });
    expect(fake.ops.some((op) => op.startsWith("KEYS"))).toBe(false);
    expect(fake.ops.some((op) => op.startsWith("FLUSHALL"))).toBe(false);
  });

  it("falls back gracefully to source fetcher when Redis is unavailable", async () => {
    const cache = new CacheService({
      keyPrefix: "testpx",
      clientProvider: async () => null,
    });

    const result = await cache.getOrSet("questions", "q:1", 600, async () => ({ ok: true }));
    expect(result.cacheStatus).toBe("bypass");
    expect(result.value).toEqual({ ok: true });
  });

  it("falls back gracefully when Redis client throws errors", async () => {
    const brokenClient: RedisClientLike = {
      async get() {
        throw new Error("Connection reset");
      },
      async set() {
        throw new Error("Readonly replica");
      },
      async del() {
        throw new Error("Timeout");
      },
      async incr() {
        throw new Error("Timeout");
      },
    };

    const cache = new CacheService({
      keyPrefix: "testpx",
      clientProvider: async () => brokenClient,
    });

    const result = await cache.getOrSet("articles", "a:1", 1800, async () => ["fallback"]);
    expect(result.cacheStatus).toBe("miss");
    expect(result.value).toEqual(["fallback"]);
    await expect(cache.invalidateNamespace("articles")).resolves.toBeUndefined();
  });
});
