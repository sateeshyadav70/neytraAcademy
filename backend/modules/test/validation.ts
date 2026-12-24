import { z } from "zod";
import { paginationQuerySchema, slugSchema } from "@/lib/validation";

export const listTestsQuerySchema = paginationQuerySchema(20).extend({
  category: slugSchema.optional(),
});

export const testSlugParamSchema = z.object({
  slug: slugSchema,
});
