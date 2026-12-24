import type { ArticleDetailDTO, ArticleDocument, ArticleSummaryDTO } from "./types";

export function mapArticleToSummaryDTO(doc: ArticleDocument): ArticleSummaryDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    type: doc.type,
    description: doc.description,
    tags: Array.isArray(doc.tags) ? [...doc.tags] : [],
    publishedAt:
      doc.publishedAt instanceof Date ? doc.publishedAt.toISOString() : String(doc.publishedAt),
    isFictionalSample: Boolean(doc.isFictionalSample),
  };
}

export function mapArticleToDetailDTO(doc: ArticleDocument): ArticleDetailDTO {
  return {
    ...mapArticleToSummaryDTO(doc),
    content: doc.content,
    ...(doc.sourceUrl ? { sourceUrl: doc.sourceUrl } : {}),
  };
}
