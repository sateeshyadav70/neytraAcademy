import { z } from "zod";
import { slugSchema } from "@/lib/validation";

export const categorySlugParamSchema = z.object({
  slug: slugSchema,
});
