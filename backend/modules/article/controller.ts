import { NextRequest } from "next/server";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { enforceRateLimit } from "@/lib/security";
import { searchParamsToObject } from "@/lib/validation";
import { articleService } from "./service";
import { articleSlugParamSchema, listArticlesQuerySchema } from "./validation";

export async function listArticlesController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "articles:list");
    const parsed = listArticlesQuerySchema.parse(
      searchParamsToObject(request.nextUrl.searchParams)
    );
    const { items, meta } = await articleService.listArticles(parsed);
    return jsonSuccess(items, "Articles fetched successfully", { meta, requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/articles" });
  }
}

export async function getArticleBySlugController(request: NextRequest, params: { slug: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "articles:detail");
    const parsed = articleSlugParamSchema.parse(params);
    const article = await articleService.getArticleBySlug(parsed.slug);
    return jsonSuccess(article, "Article fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/articles/:slug" });
  }
}
