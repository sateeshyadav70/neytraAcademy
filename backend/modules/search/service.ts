import { articlePath } from "@/lib/utilities/routes";
import { ARTICLE_TYPE_LABELS, CACHE_NAMESPACE, CACHE_TTL } from "@/lib/constants";
import { connectToDatabase } from "@/lib/database/mongoose";
import { cacheService } from "@/lib/redis/cache";
import { normalizeSearchQuery, sha256 } from "@/lib/utils";
import { buildPaginationMeta } from "@/lib/validation";
import type { PaginationMeta } from "@/types/api";
import { searchRepository } from "./repository";
import type { SearchEntityType, SearchResponseData, SearchResultItem } from "./types";

export class SearchService {
  async search(params: {
    q: string;
    type: SearchEntityType;
    page: number;
    limit: number;
  }): Promise<{ data: SearchResponseData; meta: PaginationMeta }> {
    const normalized = normalizeSearchQuery(params.q);
    const hash = sha256(normalized);
    const suffix = `search:v2:${params.type}:${hash}:${params.page}:${params.limit}`;

    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.SEARCH,
      suffix,
      CACHE_TTL.SEARCH,
      async () => {
        await connectToDatabase();

        const { counts, categories, topics, tests, articles, questions } =
          await searchRepository.search({
            query: normalized,
            type: params.type,
            page: params.page,
            limit: params.limit,
          });

        const items: SearchResultItem[] = [];

        for (const c of categories)
          items.push({
            id: c._id.toString(),
            entityType: "category",
            title: c.name,
            snippet: c.description,
            href: "/practice/" + c.slug,
            badge: "Category",
          });
        for (const t of topics) {
          items.push({
            id: t._id.toString(),
            entityType: "topic",
            title: t.name,
            snippet: t.description,
            href: `/topics/${t._id.toString()}`,
            badge: "Topic",
          });
        }

        for (const test of tests) {
          items.push({
            id: test._id.toString(),
            entityType: "test",
            title: test.title,
            snippet: test.description,
            href: `/online-test/${test.slug}`,
            badge: "Mock Test",
          });
        }

        for (const article of articles) {
          items.push({
            id: article._id.toString(),
            entityType: "article",
            title: article.title,
            snippet: article.description,
            href: articlePath(article),
            badge: ARTICLE_TYPE_LABELS[article.type] ?? "Article",
          });
        }

        for (const q of questions) {
          const snippet =
            q.questionText.length > 180 ? `${q.questionText.slice(0, 177)}...` : q.questionText;
          items.push({
            id: q._id.toString(),
            entityType: "question",
            title: snippet,
            snippet: `Difficulty: ${q.difficulty}`,
            href: `/topics/${q.topicId.toString()}?question=${q._id}`,
            badge: q.difficulty,
          });
        }

        const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
        return {
          data: { query: params.q.trim(), type: params.type, items, counts },
          meta: buildPaginationMeta(params.page, params.limit, total),
        };
      },
    );
    return value;
  }
}
export const searchService = new SearchService();
