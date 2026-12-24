import { getEnv } from "@/config/env";
import { ForbiddenError } from "@/lib/errors";

export function verifySameOrigin(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return;
  }

  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site" || (!origin && site && site !== "same-origin")) {
    throw new ForbiddenError("Cross-site state-changing request rejected");
  }
  if (!origin) return;
  const env = getEnv();
  if (origin === new URL(env.NEXT_PUBLIC_APP_URL).origin) return;
  if (env.NODE_ENV === "development" && origin === new URL(request.url).origin) return;
  throw new ForbiddenError("Cross-origin write request rejected");
}
