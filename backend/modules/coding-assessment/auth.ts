import crypto from "crypto";
import { getEnv } from "@/config/env";
import { ForbiddenError, ServiceUnavailableError, UnauthorizedError } from "@/lib/errors";
import { getSessionIdFromRequest } from "@/lib/security";

export function requireStudentSession(request: Request): string {
  const sessionId = getSessionIdFromRequest(request);
  if (!sessionId) throw new UnauthorizedError("Start the assessment in this browser session first");
  return sessionId;
}

export function requireAdmin(request: Request): string {
  const configured = getEnv().CODING_ASSESSMENT_ADMIN_TOKEN;
  if (!configured) {
    throw new ServiceUnavailableError("Instructor access is not configured on this deployment");
  }
  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7) : "";
  const expectedBytes = Buffer.from(configured);
  const providedBytes = Buffer.from(provided);
  const valid =
    providedBytes.length === expectedBytes.length &&
    crypto.timingSafeEqual(providedBytes, expectedBytes);
  if (!valid) throw new UnauthorizedError("Instructor credentials are required");
  return "deployment-instructor";
}

export function requireAttemptOwner(owner: string, sessionId: string): void {
  if (owner !== sessionId) throw new ForbiddenError("This attempt belongs to another student session");
}
