import type { ApiResponse } from "@/types/api";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function request<T>(path: string, options: RequestInit = {}) {
  const response = await fetch("/api/v1/" + path, {
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
    ...options,
  });
  const body: ApiResponse<T> = await response.json();
  if (!body.success)
    throw new ApiError(body.error.details?.[0]?.message || body.message, response.status);
  return body;
}
export function send<T>(path: string, body: object = {}, method = "POST") {
  return request<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
export function failure(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Could not reach the server. Check your connection and retry.";
}
