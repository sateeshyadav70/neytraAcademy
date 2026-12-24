import { CACHE_NAMESPACE, CACHE_TTL } from "@/lib/constants";
import { connectToDatabase } from "@/lib/database/mongoose";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { cacheService } from "@/lib/redis/cache";
import { shuffle } from "@/lib/utils";
import { buildPaginationMeta } from "@/lib/validation";
import { attemptService } from "@/modules/attempt/service";
import type { ActiveAttemptDTO } from "@/modules/attempt/types";
import { CategoryModel } from "@/modules/category/model";
import type { CategoryDocument } from "@/modules/category/types";
import { QuestionModel } from "@/modules/question/model";
import type { QuestionDocument } from "@/modules/question/types";
import { TopicModel } from "@/modules/topic/model";
import type { PaginationMeta } from "@/types/api";
import { mapTestToDTO } from "./mapper";
import { testRepository } from "./repository";
import type { TestDTO, TestDocument } from "./types";

export class TestService {
  async listTests(params: {
    categorySlug?: string;
    page: number;
    limit: number;
  }): Promise<{ items: TestDTO[]; meta: PaginationMeta }> {
    const suffix = `tests:${params.categorySlug ?? "all"}:${params.page}:${params.limit}`;
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.TESTS,
      suffix,
      CACHE_TTL.TESTS,
      async () => {
        await connectToDatabase();
        let categoryDoc: CategoryDocument | null = null;
        if (params.categorySlug) {
          categoryDoc = await CategoryModel.findOne({
            slug: params.categorySlug,
            isActive: true,
          })
            .select("_id name slug")
            .lean<CategoryDocument | null>()
            .exec();
          if (!categoryDoc) {
            throw new NotFoundError(
              `Category '${params.categorySlug}' was not found`,
            );
          }
        }

        const { docs, total } = await testRepository.findPaginated({
          categoryId: categoryDoc?._id,
          page: params.page,
          limit: params.limit,
        });

        const categories = categoryDoc
          ? [categoryDoc]
          : await CategoryModel.find({ isActive: true })
              .select("_id name slug")
              .lean<CategoryDocument[]>()
              .exec();
        const catMap = new Map(categories.map((c) => [c._id.toString(), c]));

        return {
          items: docs.map((doc) => {
            const cat = catMap.get(doc.categoryId.toString());
            return mapTestToDTO(doc, { slug: cat?.slug, name: cat?.name });
          }),
          meta: buildPaginationMeta(params.page, params.limit, total),
        };
      },
    );
    return value;
  }

  async getTestBySlug(slug: string): Promise<TestDTO> {
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.TESTS,
      `test:${slug}`,
      CACHE_TTL.TESTS,
      async () => {
        await connectToDatabase();
        const doc = await testRepository.findBySlug(slug);
        if (!doc) {
          throw new NotFoundError(`Test '${slug}' was not found`);
        }
        const category = await CategoryModel.findById(doc.categoryId)
          .select("_id name slug")
          .lean<CategoryDocument | null>()
          .exec();
        return mapTestToDTO(doc, {
          slug: category?.slug,
          name: category?.name,
        });
      },
    );
    return value;
  }

  async selectQuestionsForTest(
    test: TestDocument,
  ): Promise<QuestionDocument[]> {
    const requested =
      test.selectionMode === "random"
        ? test.selectionRules?.topicIds
        : undefined;
    const topicIds = await TopicModel.distinct("_id", {
      categoryId: test.categoryId,
      isActive: true,
      ...(requested?.length && { _id: { $in: requested } }),
    }).exec();
    if (!topicIds.length)
      throw new BadRequestError("This test has no active topics");

    if (test.selectionMode === "fixed") {
      if (!test.questionIds || test.questionIds.length === 0) {
        throw new BadRequestError("This test has no configured questions");
      }
      const docs = await QuestionModel.find({
        _id: { $in: test.questionIds },
        topicId: { $in: topicIds },
        isActive: true,
      })
        .select(
          "_id topicId questionText questionType options correctOptionId explanation difficulty tags codeSnippet tableData",
        )
        .lean<QuestionDocument[]>()
        .exec();

      const byId = new Map(docs.map((d) => [d._id.toString(), d]));
      const ordered: QuestionDocument[] = [];
      for (const id of test.questionIds) {
        const doc = byId.get(id.toString());
        if (doc) ordered.push(doc);
      }
      if (
        ordered.length !== test.questionCount ||
        byId.size !== test.questionCount
      ) {
        throw new BadRequestError(
          "No active questions available for this test",
        );
      }
      return ordered;
    }

    // Random selection mode
    const rules = test.selectionRules;
    const count = rules?.questionCount ?? test.questionCount;
    const match: Record<string, unknown> = {
      isActive: true,
      topicId: { $in: topicIds },
    };
    if (rules?.difficulty) {
      match.difficulty = rules.difficulty;
    }

    let pool = await QuestionModel.aggregate<QuestionDocument>([
      { $match: match },
      { $sample: { size: count } },
      {
        $project: {
          _id: 1,
          topicId: 1,
          questionText: 1,
          questionType: 1,
          options: 1,
          correctOptionId: 1,
          explanation: 1,
          difficulty: 1,
          tags: 1,
          codeSnippet: 1,
          tableData: 1,
        },
      },
    ]).exec();

    // If difficulty-filtered pool is smaller than desired count, top up from same topics.
    if (pool.length < count && rules?.difficulty) {
      const existingIds = pool.map((p) => p._id);
      const fallbackMatch: Record<string, unknown> = {
        isActive: true,
        _id: { $nin: existingIds },
      };
      fallbackMatch.topicId = { $in: topicIds };
      const extra = await QuestionModel.aggregate<QuestionDocument>([
        { $match: fallbackMatch },
        { $sample: { size: count - pool.length } },
      ]).exec();
      pool = pool.concat(extra);
    }

    if (pool.length !== test.questionCount) {
      throw new BadRequestError(
        "No active questions available to generate this test",
      );
    }

    return shuffle(pool);
  }

  async startTestAttempt(
    slug: string,
    sessionId: string,
  ): Promise<ActiveAttemptDTO> {
    await connectToDatabase();
    const test = await testRepository.findBySlug(slug);
    if (!test) {
      throw new NotFoundError(`Test '${slug}' was not found`);
    }

    const questions = await this.selectQuestionsForTest(test);
    return attemptService.createAttempt({ test, questions, sessionId });
  }
}

export const testService = new TestService();

