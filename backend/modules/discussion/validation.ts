import { z } from "zod";
import { objectIdSchema, paginationQuerySchema } from "@/lib/validation";

export const listDiscussionsQuerySchema = paginationQuerySchema(20);

export const discussionQuestionParamSchema = z.object({
  id: objectIdSchema,
});

export const createDiscussionBodySchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(60, "Display name cannot exceed 60 characters")
    .regex(/^[\p{L}\p{N}\s._-]+$/u, "Display name contains invalid characters"),
  message: z
    .string()
    .trim()
    .min(3, "Message must be at least 3 characters")
    .max(1500, "Message cannot exceed 1500 characters"),
  parentId: objectIdSchema.nullable().optional(),
});
