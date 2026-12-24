import { z } from "zod";
import { PAGINATION } from "@/lib/constants";
import { paginationQuerySchema } from "@/lib/validation";

export const searchQuerySchema = paginationQuerySchema(PAGINATION.DEFAULT_SEARCH_LIMIT).extend({
  q: z
    .string()
    .trim()
    .min(2, "Search query must be at least 2 characters")
    .max(100, "Search query cannot exceed 100 characters"),
  type: z.enum(["all", "categories", "questions", "topics", "tests", "articles"]).default("all"),
});
