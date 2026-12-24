import { CACHE_NAMESPACE, CACHE_TTL } from "@/lib/constants";
import { connectToDatabase } from "@/lib/database/mongoose";
import { NotFoundError } from "@/lib/errors";
import { cacheService } from "@/lib/redis/cache";
import { CategoryModel } from "@/modules/category/model";
import type { CategoryDocument } from "@/modules/category/types";
import { QuestionModel } from "@/modules/question/model";
import { mapTopicToDTO } from "./mapper";
import { topicRepository } from "./repository";
import type { TopicDTO } from "./types";

export class TopicService {
  async listTopics(categorySlug?: string): Promise<TopicDTO[]> {
    const cacheSuffix = `topics:${categorySlug ?? "all"}`;
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.TOPICS,
      cacheSuffix,
      CACHE_TTL.TOPICS,
      async () => {
        await connectToDatabase();
        let categoryDoc: CategoryDocument | null = null;
        if (categorySlug) {
          categoryDoc = await CategoryModel.findOne({ slug: categorySlug, isActive: true })
            .select("_id name slug")
            .lean<CategoryDocument | null>()
            .exec();
          if (!categoryDoc) {
            throw new NotFoundError(`Category '${categorySlug}' was not found`);
          }
        }

        const topics = await topicRepository.findActive(categoryDoc?._id);
        const topicIds = topics.map((t) => t._id);

        const [categories, questionCounts] = await Promise.all([
          categoryDoc
            ? Promise.resolve([categoryDoc])
            : CategoryModel.find({ isActive: true })
                .select("_id name slug")
                .lean<CategoryDocument[]>()
                .exec(),
          topicIds.length > 0
            ? QuestionModel.aggregate<{ _id: string; count: number }>([
                { $match: { topicId: { $in: topicIds }, isActive: true } },
                { $group: { _id: { $toString: "$topicId" }, count: { $sum: 1 } } },
              ]).exec()
            : Promise.resolve([]),
        ]);

        const catMap = new Map(categories.map((c) => [c._id.toString(), c]));
        const qCountMap = new Map(questionCounts.map((q) => [q._id, q.count]));

        return topics.map((t) => {
          const cat = catMap.get(t.categoryId.toString());
          return mapTopicToDTO(t, {
            categorySlug: cat?.slug,
            categoryName: cat?.name,
            questionCount: qCountMap.get(t._id.toString()) ?? 0,
          });
        });
      }
    );
    return value;
  }

  async getTopicById(id: string): Promise<TopicDTO> {
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.TOPICS,
      `topic:${id}`,
      CACHE_TTL.TOPICS,
      async () => {
        await connectToDatabase();
        const topic = await topicRepository.findById(id);
        if (!topic) {
          throw new NotFoundError("Topic was not found");
        }

        const [category, questionCount] = await Promise.all([
          CategoryModel.findById(topic.categoryId)
            .select("_id name slug")
            .lean<CategoryDocument | null>()
            .exec(),
          QuestionModel.countDocuments({ topicId: topic._id, isActive: true }).exec(),
        ]);

        return mapTopicToDTO(topic, {
          categorySlug: category?.slug,
          categoryName: category?.name,
          questionCount,
        });
      }
    );
    return value;
  }
}

export const topicService = new TopicService();
