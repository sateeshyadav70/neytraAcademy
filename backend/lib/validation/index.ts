import { z } from "zod";
import { PAGINATION } from "@/lib/constants";

export const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Must be a valid 24-character ObjectId");

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format");

export const paginationQuerySchema = (defaultLimit: number = PAGINATION.DEFAULT_LIST_LIMIT) =>
  z.object({
    page: z.coerce
      .number()
      .int()
      .min(1, "page must be at least 1")
      .max(10000, "page is out of range")
      .default(PAGINATION.DEFAULT_PAGE),
    limit: z.coerce
      .number()
      .int()
      .min(1, "limit must be at least 1")
      .max(PAGINATION.MAX_LIMIT, `limit cannot exceed ${PAGINATION.MAX_LIMIT}`)
      .default(defaultLimit),
  });

export function buildPaginationMeta(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function searchParamsToObject(searchParams: URLSearchParams): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of searchParams.entries()) {
    result[key] = value;
  }
  return result;
}
