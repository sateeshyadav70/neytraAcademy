import { z } from "zod";
import { objectIdSchema, slugSchema } from "@/lib/validation";

export const listTopicsQuerySchema = z.object({
  category: slugSchema.optional(),
});

export const topicIdParamSchema = z.object({
  id: objectIdSchema,
});
