import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

import mongoose from "mongoose";
import { CACHE_NAMESPACE } from "@/lib/constants";
import { connectToDatabase, disconnectDatabase } from "@/lib/database/mongoose";
import { cacheService } from "@/lib/redis/cache";
import { disconnectRedis } from "@/lib/redis/client";
import { ArticleModel } from "@/modules/article/model";
import { CategoryModel } from "@/modules/category/model";
import { DiscussionModel } from "@/modules/discussion/model";
import { QuestionModel } from "@/modules/question/model";
import { TestModel } from "@/modules/test/model";
import { TopicModel } from "@/modules/topic/model";
import { buildSeedDataset } from "./build-dataset";
import { validateSeedDataset } from "./validators/dataset-validator";

export async function runSeed(options?: {
  mongoUri?: string;
  skipRedisInvalidation?: boolean;
}) {
  const startedAt = Date.now();
  const dataset = buildSeedDataset();
  const report = validateSeedDataset(dataset);

  if (!report.valid) {
    console.error("Seed validation failed:");
    for (const err of report.errors) {
      console.error(`  - ${err}`);
    }
    throw new Error(
      `Seed dataset validation failed with ${report.errors.length} error(s)`,
    );
  }

  await connectToDatabase(options?.mongoUri);

  // Ensure indexes exist safely without dropping data
  await Promise.all([
    CategoryModel.createIndexes(),
    TopicModel.createIndexes(),
    QuestionModel.createIndexes(),
    TestModel.createIndexes(),
    ArticleModel.createIndexes(),
    DiscussionModel.createIndexes(),
  ]);

  // 1. Categories
  const categoryOps = dataset.categories.map((c) => ({
    updateOne: {
      filter: { slug: c.slug },
      update: {
        $set: {
          name: c.name,
          description: c.description,
          icon: c.icon,
          displayOrder: c.displayOrder,
          isActive: true,
        },
        $setOnInsert: { slug: c.slug },
      },
      upsert: true,
    },
  }));
  await CategoryModel.bulkWrite(categoryOps, { ordered: false });

  const categoryDocs = await CategoryModel.find({
    slug: { $in: dataset.categories.map((c) => c.slug) },
  })
    .select("_id slug")
    .lean<Array<{ _id: mongoose.Types.ObjectId; slug: string }>>()
    .exec();
  const categoryIdBySlug = new Map(categoryDocs.map((c) => [c.slug, c._id]));

  // 2. Topics
  const topicOps = dataset.topics.map((t) => {
    const categoryId = categoryIdBySlug.get(t.categorySlug)!;
    return {
      updateOne: {
        filter: { categoryId, slug: t.slug },
        update: {
          $set: {
            name: t.name,
            description: t.description,
            formulas: t.formulas,
            instructions: t.instructions,
            displayOrder: t.displayOrder,
            isActive: true,
          },
          $setOnInsert: { categoryId, slug: t.slug },
        },
        upsert: true,
      },
    };
  });
  await TopicModel.bulkWrite(topicOps, { ordered: false });

  const topicDocs = await TopicModel.find({})
    .select("_id categoryId slug")
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        categoryId: mongoose.Types.ObjectId;
        slug: string;
      }>
    >()
    .exec();
  const slugByCategoryId = new Map(
    categoryDocs.map((c) => [c._id.toString(), c.slug]),
  );
  const topicIdByComposite = new Map<string, mongoose.Types.ObjectId>();
  for (const t of topicDocs) {
    const catSlug = slugByCategoryId.get(t.categoryId.toString());
    if (catSlug) {
      topicIdByComposite.set(`${catSlug}::${t.slug}`, t._id);
    }
  }

  // 3. Questions
  const questionOps = dataset.questions.map((q) => {
    const topicId = topicIdByComposite.get(
      `${q.categorySlug}::${q.topicSlug}`,
    )!;
    return {
      updateOne: {
        filter: { seedKey: q.seedKey },
        update: {
          $set: {
            topicId,
            questionText: q.questionText,
            questionType: q.questionType,
            options: q.options,
            correctOptionId: q.correctOptionId,
            explanation: q.explanation,
            difficulty: q.difficulty,
            tags: q.tags,
            ...(q.codeSnippet
              ? { codeSnippet: q.codeSnippet }
              : { codeSnippet: undefined }),
            ...(q.tableData
              ? { tableData: q.tableData }
              : { tableData: undefined }),
            isActive: true,
          },
          $setOnInsert: { seedKey: q.seedKey },
        },
        upsert: true,
      },
    };
  });
  await QuestionModel.bulkWrite(questionOps, { ordered: false });

  const questionDocs = await QuestionModel.find({
    seedKey: { $in: dataset.questions.map((q) => q.seedKey) },
  })
    .select("_id topicId seedKey")
    .sort({ seedKey: 1 })
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        topicId: mongoose.Types.ObjectId;
        seedKey: string;
      }>
    >()
    .exec();
  const questionIdBySeedKey = new Map(
    questionDocs.map((q) => [q.seedKey, q._id]),
  );

  const questionsByTopicId = new Map<string, mongoose.Types.ObjectId[]>();
  for (const q of questionDocs) {
    const key = q.topicId.toString();
    const arr = questionsByTopicId.get(key) ?? [];
    arr.push(q._id);
    questionsByTopicId.set(key, arr);
  }

  // 4. Tests
  const testOps = dataset.tests.map((test) => {
    const categoryId = categoryIdBySlug.get(test.categorySlug)!;
    const topicIds = (test.fixedTopicSlugs ?? [])
      .map((ts) => topicIdByComposite.get(test.categorySlug + "::" + ts))
      .filter((id): id is mongoose.Types.ObjectId => Boolean(id));

    const fixedIds: mongoose.Types.ObjectId[] = [];
    if (test.selectionMode === "fixed") {
      const groups = topicIds.map(
        (id) => questionsByTopicId.get(String(id)) ?? [],
      );
      for (let i = 0; fixedIds.length < test.questionCount; i++) {
        const round = groups.flatMap((group) => group.slice(i, i + 1));
        if (!round.length)
          throw new Error("Insufficient questions for " + test.slug);
        fixedIds.push(...round.slice(0, test.questionCount - fixedIds.length));
      }
    }

    const effectiveCount =
      test.selectionMode === "fixed" ? fixedIds.length : test.questionCount;
    const totalMarks =
      Math.round(effectiveCount * test.marksPerQuestion * 100) / 100;

    return {
      updateOne: {
        filter: { slug: test.slug },
        update: {
          $set: {
            title: test.title,
            categoryId,
            description: test.description,
            selectionMode: test.selectionMode,
            questionIds: fixedIds,
            selectionRules:
              test.selectionMode === "random"
                ? {
                    questionCount: effectiveCount,
                    ...(topicIds.length > 0 ? { topicIds } : {}),
                    ...(test.difficulty ? { difficulty: test.difficulty } : {}),
                  }
                : undefined,
            durationSeconds: test.durationSeconds,
            instructions: test.instructions,
            questionCount: effectiveCount,
            totalMarks,
            marksPerQuestion: test.marksPerQuestion,
            negativeMarking: test.negativeMarking,
            isActive: true,
          },
          $setOnInsert: { slug: test.slug },
        },
        upsert: true,
      },
    };
  });
  await TestModel.bulkWrite(testOps, { ordered: false });

  // 5. Articles
  const articleOps = dataset.articles.map((a) => ({
    updateOne: {
      filter: { slug: a.slug },
      update: {
        $set: {
          title: a.title,
          type: a.type,
          description: a.description,
          content: a.content,
          tags: a.tags,
          publishedAt: new Date(a.publishedAt),
          sourceUrl: a.sourceUrl,
          isFictionalSample: a.isFictionalSample,
          isPublished: true,
        },
        $setOnInsert: { slug: a.slug },
      },
      upsert: true,
    },
  }));
  await ArticleModel.bulkWrite(articleOps, { ordered: false });

  // 6. Discussions (idempotent by deterministic marker in anonymousSessionId = `seed:${seedKey}`)
  const rootIdBySeedKey = new Map<string, mongoose.Types.ObjectId>();
  const roots = dataset.discussions.filter((d) => !d.parentSeedKey);
  for (const d of roots) {
    const qId = questionIdBySeedKey.get(d.questionSeedKey)!;
    const marker = `seed:${d.seedKey}`;
    const doc = await DiscussionModel.findOneAndUpdate(
      { anonymousSessionId: marker, questionId: qId },
      {
        $set: {
          displayName: d.displayName,
          message: d.message,
          parentId: null,
          status: "approved",
        },
        $setOnInsert: { anonymousSessionId: marker, questionId: qId },
      },
      { upsert: true, new: true },
    )
      .select("_id")
      .lean<{ _id: mongoose.Types.ObjectId }>()
      .exec();
    rootIdBySeedKey.set(d.seedKey, doc._id);
  }

  const replies = dataset.discussions.filter((d) => Boolean(d.parentSeedKey));
  for (const d of replies) {
    const qId = questionIdBySeedKey.get(d.questionSeedKey)!;
    const parentId = rootIdBySeedKey.get(d.parentSeedKey!) ?? null;
    const marker = `seed:${d.seedKey}`;
    await DiscussionModel.findOneAndUpdate(
      { anonymousSessionId: marker, questionId: qId },
      {
        $set: {
          displayName: d.displayName,
          message: d.message,
          parentId,
          status: "approved",
        },
        $setOnInsert: { anonymousSessionId: marker, questionId: qId },
      },
      { upsert: true, new: true },
    ).exec();
  }

  // 7. Invalidate Redis namespace versions (best-effort; never uses KEYS/FLUSHALL)
  if (!options?.skipRedisInvalidation) {
    await cacheService.invalidateNamespace(
      CACHE_NAMESPACE.CATEGORIES,
      CACHE_NAMESPACE.TOPICS,
      CACHE_NAMESPACE.QUESTIONS,
      CACHE_NAMESPACE.TESTS,
      CACHE_NAMESPACE.ARTICLES,
      CACHE_NAMESPACE.SEARCH,
      ...new Set(
        dataset.discussions.map((d) =>
          CACHE_NAMESPACE.discussionsFor(
            String(questionIdBySeedKey.get(d.questionSeedKey)),
          ),
        ),
      ),
    );
  }

  const [categories, topics, questions, tests, articles, discussions] =
    await Promise.all([
      CategoryModel.countDocuments({}).exec(),
      TopicModel.countDocuments({}).exec(),
      QuestionModel.countDocuments({}).exec(),
      TestModel.countDocuments({}).exec(),
      ArticleModel.countDocuments({}).exec(),
      DiscussionModel.countDocuments({}).exec(),
    ]);

  return {
    durationMs: Date.now() - startedAt,
    counts: { categories, topics, questions, tests, articles, discussions },
  };
}

const isDirectExecution =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("scripts/seed/index.ts");

if (isDirectExecution) {
  runSeed()
    .then((summary) => {
      console.log(
        JSON.stringify({ status: "ok", action: "seed", ...summary }, null, 2),
      );
    })
    .catch((err) => {
      console.error("Seed execution failed:", err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await disconnectRedis();
      await disconnectDatabase();
    });
}
