import { NextRequest } from "next/server";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { enforceRateLimit } from "@/lib/security";
import { categoryService } from "./service";
import { categorySlugParamSchema } from "./validation";

export async function listCategoriesController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "categories:list");
    const categories = await categoryService.listCategories();
    return jsonSuccess(categories, "Categories fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/categories" });
  }
}

export async function getCategoryBySlugController(
  request: NextRequest,
  params: { slug: string }
) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "categories:detail");
    const parsed = categorySlugParamSchema.parse(params);
    const category = await categoryService.getCategoryBySlug(parsed.slug);
    return jsonSuccess(category, "Category fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/categories/:slug" });
  }
}
