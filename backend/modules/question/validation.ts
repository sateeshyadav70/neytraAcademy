import { z } from "zod";
import { DIFFICULTY_LEVELS, PAGINATION } from "@/lib/constants";
import { objectIdSchema, paginationQuerySchema } from "@/lib/validation";

export const listQuestionsQuerySchema = paginationQuerySchema(
  PAGINATION.DEFAULT_QUESTIONS_LIMIT
).extend({
  topicId: objectIdSchema,
  difficulty: z.enum(DIFFICULTY_LEVELS).optional(),
});

export const questionIdParamSchema = z.object({
  id: objectIdSchema,
});

export const checkAnswerBodySchema = z.object({
  selectedOptionId: z.string().trim().min(1, "selectedOptionId is required").max(32),
});
