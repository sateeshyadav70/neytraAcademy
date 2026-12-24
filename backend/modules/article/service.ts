import { CACHE_NAMESPACE, CACHE_TTL, type ArticleType } from "@/lib/constants";
import { connectToDatabase } from "@/lib/database/mongoose";
import { NotFoundError } from "@/lib/errors";
import { cacheService } from "@/lib/redis/cache";
import { buildPaginationMeta } from "@/lib/validation";
import type { PaginationMeta } from "@/types/api";
import { mapArticleToDetailDTO, mapArticleToSummaryDTO } from "./mapper";
import { articleRepository } from "./repository";
import type { ArticleDetailDTO, ArticleSummaryDTO } from "./types";

export class ArticleService {
  async listArticles(params: {
    type?: ArticleType;
    page: number;
    limit: number;
  }): Promise<{ items: ArticleSummaryDTO[]; meta: PaginationMeta }> {
    const suffix = `articles:${params.type ?? "all"}:${params.page}:${params.limit}`;
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.ARTICLES,
      suffix,
      CACHE_TTL.ARTICLES,
      async () => {
        await connectToDatabase();
        const { docs, total } = await articleRepository.findPaginated(params);
        return {
          items: docs.map(mapArticleToSummaryDTO),
          meta: buildPaginationMeta(params.page, params.limit, total),
        };
      }
    );
    return value;
  }

  async getArticleBySlug(slug: string): Promise<ArticleDetailDTO> {
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.ARTICLES,
      `article:${slug}`,
      CACHE_TTL.ARTICLES,
      async () => {
        await connectToDatabase();
        const doc = await articleRepository.findBySlug(slug);
        if (!doc) {
          throw new NotFoundError(`Article '${slug}' was not found`);
        }
        return mapArticleToDetailDTO(doc);
      }
    );
    return value;
  }
}

export const articleService = new ArticleService();
