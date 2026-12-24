import { CACHE_NAMESPACE, CACHE_TTL } from "@/lib/constants";
import { connectToDatabase } from "@/lib/database/mongoose";
import { NotFoundError } from "@/lib/errors";
import { cacheService } from "@/lib/redis/cache";
import { QuestionModel } from "@/modules/question/model";
import { TopicModel } from "@/modules/topic/model";
import type { TopicDocument } from "@/modules/topic/types";
import { mapCategoryToDTO } from "./mapper";
import { categoryRepository } from "./repository";
import type { CategoryDTO, CategoryDetailDTO } from "./types";

export class CategoryService {
  async listCategories(): Promise<CategoryDTO[]> {
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.CATEGORIES,
      "categories:all",
      CACHE_TTL.CATEGORIES,
      async () => {
        await connectToDatabase();
        const [categories, topicCounts] = await Promise.all([
          categoryRepository.findAllActive(),
          TopicModel.aggregate<{ _id: string; count: number }>([
            { $match: { isActive: true } },
            { $group: { _id: { $toString: "$categoryId" }, count: { $sum: 1 } } },
          ]).exec(),
        ]);

        const countMap = new Map<string, number>(topicCounts.map((c) => [c._id, c.count]));
        return categories.map((cat) => mapCategoryToDTO(cat, countMap.get(cat._id.toString()) ?? 0));
      }
    );
    return value;
  }

  async getCategoryBySlug(slug: string): Promise<CategoryDetailDTO> {
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.CATEGORIES,
      `category:${slug}`,
      CACHE_TTL.CATEGORIES,
      async () => {
        await connectToDatabase();
        const category = await categoryRepository.findBySlug(slug);
        if (!category) {
          throw new NotFoundError(`Category '${slug}' was not found`);
        }

        const topics = await TopicModel.find({ categoryId: category._id, isActive: true })
          .select("_id name slug description displayOrder")
          .sort({ displayOrder: 1, name: 1 })
          .lean<TopicDocument[]>()
          .exec();

        const topicIds = topics.map((t) => t._id);
        const questionCounts =
          topicIds.length > 0
            ? await QuestionModel.aggregate<{ _id: string; count: number }>([
                { $match: { topicId: { $in: topicIds }, isActive: true } },
                { $group: { _id: { $toString: "$topicId" }, count: { $sum: 1 } } },
              ]).exec()
            : [];

        const qCountMap = new Map<string, number>(questionCounts.map((q) => [q._id, q.count]));

        return {
          ...mapCategoryToDTO(category, topics.length),
          topics: topics.map((t) => ({
            id: t._id.toString(),
            name: t.name,
            slug: t.slug,
            description: t.description,
            displayOrder: t.displayOrder,
            questionCount: qCountMap.get(t._id.toString()) ?? 0,
          })),
        };
      }
    );
    return value;
  }
}

export const categoryService = new CategoryService();
