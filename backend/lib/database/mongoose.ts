import mongoose, { type Mongoose } from "mongoose";
import { getEnv } from "@/config/env";
import { logger } from "@/lib/logger";

interface MongooseCache {
  listenersAttached?: boolean;
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
  lastError: string | null;
}

const globalForMongoose = globalThis as typeof globalThis & {
  __prepbixMongoose?: MongooseCache;
};

const cache: MongooseCache = globalForMongoose.__prepbixMongoose ?? {
  conn: null,
  promise: null,
  lastError: null,
};

globalForMongoose.__prepbixMongoose = cache;

function attachListeners() {
  if (cache.listenersAttached) return;
  cache.listenersAttached = true;

  mongoose.connection.on("connected", () => {
    cache.lastError = null;
    logger.info({ db: mongoose.connection.name }, "MongoDB connected");
  });

  mongoose.connection.on("error", (err) => {
    cache.lastError =
      err instanceof Error ? err.message : "MongoDB connection error";
    logger.error({ err }, "MongoDB connection error");
  });

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected");
  });
}

export async function connectToDatabase(
  overrideUri?: string,
): Promise<Mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  const uri = overrideUri ?? getEnv().MONGODB_URI;
  attachListeners();

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, {
        maxPoolSize: 10,
        minPoolSize: 0,
        autoIndex: process.env.NODE_ENV !== "production",
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        socketTimeoutMS: 30000,
        bufferCommands: false,
      })
      .then((instance) => {
        cache.conn = instance;
        cache.lastError = null;
        return instance;
      })
      .catch((err) => {
        cache.promise = null;
        cache.conn = null;
        cache.lastError =
          err instanceof Error ? err.message : "Failed to connect to MongoDB";
        logger.error({ err }, "Failed to establish MongoDB connection");
        throw err;
      })
      .finally(() => {
        cache.promise = null;
      });
  }

  return cache.promise;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  cache.conn = null;
  cache.promise = null;
}

export interface DatabaseStatus {
  status: "up" | "down";
  readyState: number;
  latencyMs?: number;
  database?: string;
  error?: string;
}

export async function checkDatabaseHealth(): Promise<DatabaseStatus> {
  const start = Date.now();
  try {
    await connectToDatabase();
    if (!mongoose.connection.db) {
      return {
        status: "down",
        readyState: mongoose.connection.readyState,
        error: "Database handle missing",
      };
    }
    await mongoose.connection.db.admin().ping();
    return {
      status: "up",
      readyState: mongoose.connection.readyState,
      latencyMs: Date.now() - start,
      ...(process.env.NODE_ENV !== "production" && {
        database: mongoose.connection.name,
      }),
    };
  } catch (err) {
    return {
      status: "down",
      readyState: mongoose.connection.readyState,
      latencyMs: Date.now() - start,
      error:
        process.env.NODE_ENV === "production"
          ? "Connection check failed"
          : err instanceof Error
            ? err.message
            : "Connection check failed",
    };
  }
}
