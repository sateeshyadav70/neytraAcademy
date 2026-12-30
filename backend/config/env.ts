import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required")
    .refine(
      (val) => val.startsWith("mongodb://") || val.startsWith("mongodb+srv://"),
      "MONGODB_URI must start with mongodb:// or mongodb+srv://",
    ),
  REDIS_URL: z
    .string()
    .min(1, "REDIS_URL is required")
    .refine(
      (val) => val.startsWith("redis://") || val.startsWith("rediss://"),
      "REDIS_URL must start with redis:// or rediss://",
    )
    .optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().startsWith("https://").optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().trim().min(1).optional(),
  REDIS_KEY_PREFIX: z
    .string()
    .min(1)
    .max(32)
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "REDIS_KEY_PREFIX must be alphanumeric with _ or -",
    )
    .default("indiabix"),
  CACHE_TTL_SECONDS: z.coerce.number().int().min(10).max(86400).default(600),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal", "silent"])
    .default("info"),
  SESSION_SECRET: z
    .string()
    .min(16, "SESSION_SECRET must be at least 16 characters"),
  CODING_ASSESSMENT_ADMIN_TOKEN: z.string().min(32).optional(),
  JUDGE0_BASE_URL: z.string().url().optional(),
  JUDGE0_AUTH_TOKEN: z.string().min(1).optional(),
  JUDGE0_CPU_TIME_SECONDS: z.coerce.number().positive().max(10).default(2),
  JUDGE0_WALL_TIME_SECONDS: z.coerce.number().positive().max(20).default(6),
  JUDGE0_MEMORY_KB: z.coerce.number().int().min(32768).max(1048576).default(262144),
  RATE_LIMIT_WINDOW_SECONDS: z.coerce
    .number()
    .int()
    .min(1)
    .max(3600)
    .default(60),
  RATE_LIMIT_MAX_REQUESTS: z.coerce
    .number()
    .int()
    .min(1)
    .max(10000)
    .default(120),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

function buildRawEnv() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_URL: getAppOrigin(),
    MONGODB_URI:
      process.env.MONGODB_URI ??
      (isProd ? "" : "mongodb://127.0.0.1:27017/prepbix"),
    REDIS_URL: process.env.REDIS_URL || (isProd ? undefined : "redis://127.0.0.1:6379"),
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL || undefined,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN || undefined,
    REDIS_KEY_PREFIX: process.env.REDIS_KEY_PREFIX ?? "indiabix",
    CACHE_TTL_SECONDS: process.env.CACHE_TTL_SECONDS ?? "600",
    LOG_LEVEL:
      process.env.LOG_LEVEL ??
      (process.env.NODE_ENV === "test" ? "silent" : "info"),
    SESSION_SECRET:
      process.env.SESSION_SECRET ??
      (isProd ? "" : "dev-only-insecure-secret-change-in-production"),
    CODING_ASSESSMENT_ADMIN_TOKEN: process.env.CODING_ASSESSMENT_ADMIN_TOKEN || undefined,
    JUDGE0_BASE_URL: process.env.JUDGE0_BASE_URL || undefined,
    JUDGE0_AUTH_TOKEN: process.env.JUDGE0_AUTH_TOKEN || undefined,
    JUDGE0_CPU_TIME_SECONDS: process.env.JUDGE0_CPU_TIME_SECONDS ?? "2",
    JUDGE0_WALL_TIME_SECONDS: process.env.JUDGE0_WALL_TIME_SECONDS ?? "6",
    JUDGE0_MEMORY_KB: process.env.JUDGE0_MEMORY_KB ?? "262144",
    RATE_LIMIT_WINDOW_SECONDS: process.env.RATE_LIMIT_WINDOW_SECONDS ?? "60",
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS ?? "120",
  };
}

export function getEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(buildRawEnv());
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = parsed.data;
  // A local checkout can keep using TCP while the REST token is being provisioned.
  if ((token && !url) || (url && !token && parsed.data.NODE_ENV === "production")) {
    throw new Error("Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN together");
  }

  if (parsed.data.NODE_ENV === "production") {
    const { SESSION_SECRET, NEXT_PUBLIC_APP_URL, REDIS_URL } = parsed.data;
    if (!url && !REDIS_URL) {
      throw new Error("Configure Upstash REST credentials or REDIS_URL in production");
    }
    if (
      SESSION_SECRET.trim().length < 32 ||
      /^(replace-with-|dev-only-)/i.test(SESSION_SECRET)
    ) {
      throw new Error(
        "Set a unique SESSION_SECRET of at least 32 characters in production",
      );
    }
    for (const value of [NEXT_PUBLIC_APP_URL, REDIS_URL]) {
      if (!value) continue;
      const url = new URL(value);
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      if (!local && !["https:", "rediss:"].includes(url.protocol)) {
        throw new Error(
          "Production requires HTTPS and Redis TLS outside loopback",
        );
      }
    }
    const app = new URL(NEXT_PUBLIC_APP_URL);
    if (
      !/^https?:$/.test(app.protocol) ||
      app.origin !== NEXT_PUBLIC_APP_URL.replace(/\/$/, "")
    ) {
      throw new Error("NEXT_PUBLIC_APP_URL must be an HTTP(S) origin");
    }
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}

// Resolve the same trusted origin for metadata and state-changing requests.
export function getAppOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured;

  // Vercel exposes the production domain even in previews. Keep previews isolated.
  const host = process.env.VERCEL_ENV === "production"
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
    : process.env.VERCEL_URL;
  if (host) return `https://${host}`;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Set NEXT_PUBLIC_APP_URL or enable Vercel system environment variables");
  }
  return "http://localhost:3000";
}
