import Redis from "ioredis";
import { getEnv } from "@/config/env";
import { logger } from "@/lib/logger";
import { getUpstashRedis } from "../../../lib/redis";

interface RedisHolder {
  client: Redis | null;
  lastError: string | null;
  connecting: Promise<Redis | null> | null;
  lastFailAt: number;
}

const globalForRedis = globalThis as typeof globalThis & {
  __prepbixRedis?: RedisHolder;
};

const holder: RedisHolder = globalForRedis.__prepbixRedis ?? {
  client: null,
  lastError: null,
  connecting: null,
  lastFailAt: 0,
};

globalForRedis.__prepbixRedis = holder;

const RETRY_COOLDOWN_MS = 5000;

function createRedisInstance(url: string): Redis {
  const client = new Redis(url, {
    lazyConnect: true,
    connectTimeout: 1500,
    commandTimeout: 1000,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy(times) {
      if (times > 1) return null;
      return 200;
    },
  });

  client.on("error", (err) => {
    holder.lastError = err.message;
    holder.lastFailAt = Date.now();
    logger.warn({ err: err.message }, "Redis client error (graceful degradation active)");
  });

  client.on("ready", () => {
    holder.lastError = null;
    logger.info("Redis client ready");
  });

  client.on("end", () => {
    if (holder.client === client) {
      holder.client = null;
    }
  });

  return client;
}

export async function getRedisClient(options?: { bypassCooldown?: boolean }): Promise<Redis | null> {
  if (holder.client && holder.client.status === "ready") {
    return holder.client;
  }

  if (
    !options?.bypassCooldown &&
    holder.lastFailAt > 0 &&
    Date.now() - holder.lastFailAt < RETRY_COOLDOWN_MS
  ) {
    return null;
  }

  if (holder.connecting) {
    return holder.connecting;
  }

  const url = getEnv().REDIS_URL;
  if (!url) return null;

  holder.connecting = (async () => {
    try {
      if (!holder.client) {
        holder.client = createRedisInstance(url);
      }

      if (holder.client.status === "wait") {
        await holder.client.connect();
      } else if (holder.client.status === "end" || holder.client.status === "close") {
        holder.client = createRedisInstance(url);
        await holder.client.connect();
      }

      if (holder.client.status === "ready") {
        holder.lastError = null;
        return holder.client;
      }

      return null;
    } catch (err) {
      holder.lastError = err instanceof Error ? err.message : "Redis connection failed";
      holder.lastFailAt = Date.now();
      logger.warn({ err: holder.lastError }, "Redis unavailable; continuing with MongoDB fallback");
      return null;
    }
  })().finally(() => {
    holder.connecting = null;
  });

  return holder.connecting;
}

export async function disconnectRedis(): Promise<void> {
  const client = holder.client;
  holder.client = null;
  holder.connecting = null;
  holder.lastFailAt = 0;
  if (!client) return;
  try {
    if (client.status === "ready" || client.status === "connect") {
      await client.quit();
    } else {
      client.disconnect();
    }
  } catch {
    client.disconnect();
  }
}

export interface RedisHealthStatus {
  status: "up" | "down";
  latencyMs?: number;
  error?: string;
}

export async function checkRedisHealth(): Promise<RedisHealthStatus> {
  const start = Date.now();
  try {
    const client = getUpstashRedis() ?? await getRedisClient({ bypassCooldown: true });
    if (!client) {
      return {
        status: "down",
        latencyMs: Date.now() - start,
        error:
          process.env.NODE_ENV === "production"
            ? "Redis unavailable"
            : holder.lastError ?? "Redis unavailable",
      };
    }
    const pong = await client.ping();
    if (pong === "PONG") {
      return {
        status: "up",
        latencyMs: Date.now() - start,
      };
    }
    return {
      status: "down",
      latencyMs: Date.now() - start,
      error: `Unexpected PING response: ${pong}`,
    };
  } catch (err) {
    return {
      status: "down",
      latencyMs: Date.now() - start,
      error:
        process.env.NODE_ENV === "production"
          ? "Redis health check failed"
          : err instanceof Error
            ? err.message
            : "Redis health check failed",
    };
  }
}

export function resetRedisStateForTests(): void {
  holder.lastFailAt = 0;
  holder.lastError = null;
}
