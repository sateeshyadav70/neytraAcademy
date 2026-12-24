import { NextRequest } from "next/server";
import { checkDatabaseHealth } from "@/lib/database/mongoose";
import { checkRedisHealth } from "@/lib/redis/client";
import { getOrCreateRequestId, jsonSuccess } from "@/lib/responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  const [mongodb, redis] = await Promise.all([checkDatabaseHealth(), checkRedisHealth()]);

  let overallStatus: "healthy" | "degraded" | "unhealthy" = "healthy";
  if (mongodb.status === "down") {
    overallStatus = "unhealthy";
  } else if (redis.status === "down") {
    overallStatus = "degraded";
  }

  const httpStatus = overallStatus === "unhealthy" ? 503 : 200;

  return jsonSuccess(
    {
      status: overallStatus,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      cacheDegraded: redis.status === "down",
      services: {
        mongodb,
        redis,
      },
    },
    overallStatus === "healthy"
      ? "All services operational"
      : overallStatus === "degraded"
        ? "Service running in degraded mode (Redis unavailable; MongoDB fallback active)"
        : "Primary database is unavailable",
    { status: httpStatus, requestId }
  );
}
