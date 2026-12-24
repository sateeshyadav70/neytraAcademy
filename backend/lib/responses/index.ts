import crypto from "crypto";
import { NextResponse } from "next/server";
import { REQUEST_ID_HEADER } from "@/lib/constants";
import { normalizeError, RateLimitError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import type { ApiErrorResponse, ApiSuccessResponse, PaginationMeta } from "@/types/api";

export function getOrCreateRequestId(request?: Request): string {
  const existing = request?.headers.get(REQUEST_ID_HEADER);
  if (existing && /^[a-zA-Z0-9._-]{8,64}$/.test(existing)) {
    return existing;
  }
  return crypto.randomUUID();
}

export function jsonSuccess<T>(
  data: T,
  message: string,
  options?: {
    status?: number;
    meta?: PaginationMeta;
    requestId?: string;
    headers?: Record<string, string>;
  }
): NextResponse<ApiSuccessResponse<T>> {
  const body: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
    ...(options?.meta ? { meta: options.meta } : {}),
  };

  const response = NextResponse.json(body, { status: options?.status ?? 200 });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set(REQUEST_ID_HEADER, options?.requestId ?? crypto.randomUUID());
  if (options?.headers) {
    for (const [k, v] of Object.entries(options.headers)) {
      response.headers.set(k, v);
    }
  }
  return response;
}

export function jsonError(
  err: unknown,
  requestId: string,
  context?: Record<string, unknown>
): NextResponse<ApiErrorResponse> {
  const appErr = normalizeError(err);

  if (appErr.statusCode >= 500) {
    logger.error(
      { err, requestId, code: appErr.code, statusCode: appErr.statusCode, ...context },
      "Unhandled API error"
    );
  } else {
    logger.warn(
      { requestId, code: appErr.code, statusCode: appErr.statusCode, message: appErr.message, ...context },
      "Handled API error"
    );
  }

  const body: ApiErrorResponse = {
    success: false,
    message: appErr.message,
    error: {
      code: appErr.code,
      ...(appErr.details ? { details: appErr.details } : {}),
      requestId,
    },
  };

  const response = NextResponse.json(body, { status: appErr.statusCode });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set(REQUEST_ID_HEADER, requestId);
  if (appErr instanceof RateLimitError) {
    response.headers.set("Retry-After", String(appErr.retryAfterSeconds));
  }
  return response;
}
