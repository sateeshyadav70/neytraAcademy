import { Redis } from "@upstash/redis";
import { getUpstashRedis } from "../../../lib/redis";
import { getEnv } from "@/config/env";
import { logger } from "@/lib/logger";
import { getRedisClient } from "@/lib/redis/client";

export interface RedisClientLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, expiryMode: "EX", time: number): Promise<unknown>;
  del(...keys: string[]): Promise<number>;
  incr(key: string): Promise<number>;
}

export interface CacheServiceOptions {
  keyPrefix?: string;
  defaultTtlSeconds?: number;
  clientProvider?: () => Promise<RedisClientLike | null>;
}

export class CacheService {
  private readonly keyPrefixOverride?: string;
  private readonly defaultTtlOverride?: number;
  private readonly clientProvider: () => Promise<RedisClientLike | Redis | null>;

  constructor(options?: CacheServiceOptions) {
    this.keyPrefixOverride = options?.keyPrefix;
    this.defaultTtlOverride = options?.defaultTtlSeconds;
    this.clientProvider = options?.clientProvider ?? (async () => getUpstashRedis() ?? getRedisClient());
  }

  private getKeyPrefix(): string {
    return this.keyPrefixOverride ?? getEnv().REDIS_KEY_PREFIX;
  }

  private getDefaultTtl(): number {
    return this.defaultTtlOverride ?? getEnv().CACHE_TTL_SECONDS;
  }

  public namespaceVersionKey(namespace: string): string {
    return `${this.getKeyPrefix()}:ns:${namespace}`;
  }

  public async getNamespaceVersion(namespace: string): Promise<number> {
    try {
      const client = await this.clientProvider();
      if (!client) return 1;
      const raw = await client.get(this.namespaceVersionKey(namespace));
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    } catch (err) {
      logger.warn(
        { event: "cache_error", op: "getNamespaceVersion", namespace, err: err instanceof Error ? err.message : String(err) },
        "Redis namespace version read failed"
      );
      return 1;
    }
  }

  public async buildKey(namespace: string, suffix: string): Promise<string> {
    const version = await this.getNamespaceVersion(namespace);
    return `${this.getKeyPrefix()}:v${version}:${suffix}`;
  }

  public async get<T>(key: string): Promise<T | null> {
    try {
      const client = await this.clientProvider();
      if (!client) return null;
      const raw = await client.get(key);
      if (raw === null) {
        logger.debug({ event: "cache_miss", key }, "Redis cache miss");
        return null;
      }
      logger.debug({ event: "cache_hit", key }, "Redis cache hit");
      // Upstash decodes JSON automatically. The TCP client returns raw strings.
      return client instanceof Redis ? (raw as T) : (JSON.parse(raw as string) as T);
    } catch (err) {
      logger.warn(
        { event: "cache_error", op: "get", key, err: err instanceof Error ? err.message : String(err) },
        "Redis GET failed; falling back to source"
      );
      return null;
    }
  }

  public async set<T>(key: string, value: T, ttlSeconds?: number): Promise<boolean> {
    const ttl = Math.max(1, Math.floor(ttlSeconds ?? this.getDefaultTtl()));
    try {
      const client = await this.clientProvider();
      if (!client) return false;
      if (client instanceof Redis) {
        await client.set(key, value, { ex: ttl });
      } else {
        await client.set(key, JSON.stringify(value), "EX", ttl);
      }
      logger.debug({ event: "cache_set", key, ttl }, "Redis cache populated");
      return true;
    } catch (err) {
      logger.warn(
        { event: "cache_error", op: "set", key, ttl, err: err instanceof Error ? err.message : String(err) },
        "Redis SET failed"
      );
      return false;
    }
  }

  public async delete(key: string): Promise<boolean> {
    try {
      const client = await this.clientProvider();
      if (!client) return false;
      await client.del(key);
      logger.debug({ event: "cache_delete", key }, "Redis cache key deleted");
      return true;
    } catch (err) {
      logger.warn(
        { event: "cache_error", op: "delete", key, err: err instanceof Error ? err.message : String(err) },
        "Redis DEL failed"
      );
      return false;
    }
  }

  /**
   * Cache-aside helper with namespace-versioned keys.
   * Falls back seamlessly to `fetcher()` whenever Redis is unavailable or fails.
   */
  public async getOrSet<T>(
    namespace: string,
    suffix: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>
  ): Promise<{ value: T; cacheStatus: "hit" | "miss" | "bypass" }> {
    const client = await this.clientProvider();
    if (!client) {
      const value = await fetcher();
      return { value, cacheStatus: "bypass" };
    }

    const key = await this.buildKey(namespace, suffix);
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return { value: cached, cacheStatus: "hit" };
    }

    const value = await fetcher();
    await this.set(key, value, ttlSeconds);
    return { value, cacheStatus: "miss" };
  }

  /**
   * O(1) namespace invalidation via atomic INCR.
   * Never uses KEYS or FLUSHALL.
   */
  public async invalidateNamespace(...namespaces: string[]): Promise<void> {
    if (namespaces.length === 0) return;
    try {
      const client = await this.clientProvider();
      if (!client) return;
      await Promise.all(
        namespaces.map(async (ns) => {
          // Reads default to version 1 before a namespace key exists.
          const key = this.namespaceVersionKey(ns);
          const version = await client.incr(key);
          const newVersion = version === 1 ? await client.incr(key) : version;
          logger.info(
            { event: "cache_invalidate", namespace: ns, version: newVersion },
            "Redis namespace invalidated"
          );
        })
      );
    } catch (err) {
      logger.warn(
        {
          event: "cache_error",
          op: "invalidateNamespace",
          namespaces,
          err: err instanceof Error ? err.message : String(err),
        },
        "Redis namespace invalidation failed"
      );
    }
  }
}

export const cacheService = new CacheService();

