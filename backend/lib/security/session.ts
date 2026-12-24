import crypto from "crypto";
import type { NextResponse } from "next/server";
import { getEnv } from "@/config/env";
import { SESSION_COOKIE_MAX_AGE_SECONDS, SESSION_COOKIE_NAME } from "@/lib/constants";

const SESSION_ID_REGEX = /^[a-f0-9]{32}$/;

function signSessionId(sessionId: string): string {
  const secret = getEnv().SESSION_SECRET;
  return crypto.createHmac("sha256", secret).update(sessionId).digest("hex");
}

function encodeCookieValue(sessionId: string): string {
  const sig = signSessionId(sessionId);
  return `${sessionId}.${sig}`;
}

export function verifySessionCookieValue(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [sessionId, providedSig] = parts;
  if (!sessionId || !providedSig || !SESSION_ID_REGEX.test(sessionId)) return null;
  if (!/^[a-f0-9]{64}$/.test(providedSig)) return null;

  const expectedSig = signSessionId(sessionId);
  const a = Buffer.from(providedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? sessionId : null;
}

export function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function getSessionIdFromRequest(request: Request): string | null {
  const raw = parseCookieHeader(request.headers.get("cookie"), SESSION_COOKIE_NAME);
  return verifySessionCookieValue(raw);
}

export function generateSessionId(): string {
  return crypto.randomBytes(16).toString("hex");
}

export function getOrIssueSessionId(request: Request): { sessionId: string; isNew: boolean } {
  const existing = getSessionIdFromRequest(request);
  if (existing) {
    return { sessionId: existing, isNew: false };
  }
  return { sessionId: generateSessionId(), isNew: true };
}

export function attachSessionCookie(response: NextResponse, sessionId: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, encodeCookieValue(sessionId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  });
}
