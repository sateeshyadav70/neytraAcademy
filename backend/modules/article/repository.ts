import type { ArticleType } from "@/lib/constants";
import { ArticleModel } from "./model";
import type { ArticleDocument } from "./types";

export class ArticleRepository {
  async findPaginated(params: {
    type?: ArticleType;
    page: number;
    limit: number;
  }): Promise<{ docs: ArticleDocument[]; total: number }> {
    const filter: Record<string, unknown> = { isPublished: true };
    if (params.type) {
      filter.type = params.type;
    }

    const skip = (params.page - 1) * params.limit;
    const [docs, total] = await Promise.all([
      ArticleModel.find(filter)
        .select("_id title slug type description tags publishedAt isFictionalSample")
        .sort({ publishedAt: -1, _id: -1 })
        .skip(skip)
        .limit(params.limit)
        .lean<ArticleDocument[]>()
        .exec(),
      ArticleModel.countDocuments(filter).exec(),
    ]);

    return { docs, total };
  }

  async findBySlug(slug: string): Promise<ArticleDocument | null> {
    return ArticleModel.findOne({ slug, isPublished: true })
      .lean<ArticleDocument | null>()
      .exec();
  }
}

export const articleRepository = new ArticleRepository();
