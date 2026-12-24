import pino from "pino";

const globalForLogger = globalThis as typeof globalThis & {
  __prepbixLogger?: pino.Logger;
};

function createLogger(): pino.Logger {
  const level =
    process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "test" ? "silent" : "info");

  return pino({
    level,
    base: {
      service: "neytra-academy",
      env: process.env.NODE_ENV ?? "development",
    },
    redact: {
      paths: [
        "req.headers.cookie",
        "req.headers.authorization",
        "MONGODB_URI",
        "REDIS_URL",
        "UPSTASH_REDIS_REST_URL",
        "UPSTASH_REDIS_REST_TOKEN",
        "SESSION_SECRET",
        "password",
        "secret",
      ],
      censor: "[REDACTED]",
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  });
}

export const logger: pino.Logger = globalForLogger.__prepbixLogger ?? createLogger();

if (process.env.NODE_ENV !== "production") {
  globalForLogger.__prepbixLogger = logger;
}
