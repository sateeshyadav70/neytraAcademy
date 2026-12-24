import { z } from "zod";
import { ARTICLE_TYPES, PAGINATION } from "@/lib/constants";
import { paginationQuerySchema, slugSchema } from "@/lib/validation";

export const listArticlesQuerySchema = paginationQuerySchema(
  PAGINATION.DEFAULT_ARTICLES_LIMIT
).extend({
  type: z.enum(ARTICLE_TYPES).optional(),
});

export const articleSlugParamSchema = z.object({
  slug: slugSchema,
});
