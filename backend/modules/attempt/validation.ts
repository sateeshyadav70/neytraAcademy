import { z } from "zod";
import { objectIdSchema } from "@/lib/validation";

export const attemptIdParamSchema = z.object({
  id: objectIdSchema,
});

export const updateAnswerBodySchema = z.object({
  questionId: objectIdSchema,
  version: z.number().int().positive().safe().optional(),
  selectedOptionId: z.string().trim().min(1).max(32).nullable(),
});
