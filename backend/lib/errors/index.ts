import { ZodError } from "zod";
import type { ApiErrorDetail } from "@/types/api";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: ApiErrorDetail[],
    isOperational = true
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message = "Invalid request", details?: ApiErrorDetail[]) {
    super(message, 400, "VALIDATION_ERROR", details);
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Bad request", details?: ApiErrorDetail[]) {
    super(message, 400, "BAD_REQUEST", details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Requested resource was not found") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message = "Request conflicts with the current resource state") {
    super(message, 409, "CONFLICT");
  }
}

export class RateLimitError extends AppError {
  public readonly retryAfterSeconds: number;

  constructor(message = "Too many requests. Please try again shortly.", retryAfterSeconds = 60) {
    super(message, 429, "RATE_LIMIT_EXCEEDED");
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = "Service is temporarily unavailable") {
    super(message, 503, "SERVICE_UNAVAILABLE");
  }
}

export function normalizeError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof ZodError) {
    const details: ApiErrorDetail[] = err.issues.map((issue) => ({
      path: issue.path.join(".") || undefined,
      message: issue.message,
    }));
    return new ValidationError("Validation failed", details);
  }

  if (typeof err === "object" && err !== null) {
    const maybeErr = err as { name?: string; code?: number; message?: string };
    if (maybeErr.name === "CastError") {
      return new ValidationError("Invalid identifier format");
    }
    if (maybeErr.code === 11000) {
      return new ConflictError("A record with this unique value already exists");
    }
    if (maybeErr.name === "MongooseServerSelectionError" || maybeErr.name === "MongoNetworkError") {
      return new ServiceUnavailableError("Database service is temporarily unavailable");
    }
  }

  const message =
    process.env.NODE_ENV === "production"
      ? "An unexpected internal error occurred"
      : err instanceof Error
        ? err.message
        : "An unexpected internal error occurred";

  return new AppError(message, 500, "INTERNAL_ERROR", undefined, false);
}
