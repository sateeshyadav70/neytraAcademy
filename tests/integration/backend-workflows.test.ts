import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runSeed } from "../../backend/scripts/seed/index";
import { connectToDatabase, disconnectDatabase } from "@/lib/database/mongoose";
import { CacheService } from "@/lib/redis/cache";
import {
  checkRedisHealth,
  disconnectRedis,
  getRedisClient,
} from "@/lib/redis/client";
import { attemptService } from "@/modules/attempt/service";
import { TestAttemptModel } from "@/modules/attempt/model";
import { categoryService } from "@/modules/category/service";
import { discussionService } from "@/modules/discussion/service";
import { QuestionModel } from "@/modules/question/model";
import { questionService } from "@/modules/question/service";
import { searchService } from "@/modules/search/service";
import { testService } from "@/modules/test/service";
import { topicService } from "@/modules/topic/service";

import { randomBytes } from "node:crypto";
import { resetEnvCacheForTests } from "@/config/env";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { TestModel } from "@/modules/test/model";
import { DiscussionModel } from "@/modules/discussion/model";

const database = "neytra_it_" + randomBytes(8).toString("hex");
const TEST_MONGO_URI = "mongodb://127.0.0.1:27017/" + database;

describe("Integration: MongoDB, Seeder, Practice, Test Engine & Search", () => {
  beforeAll(async () => {
    process.env.MONGODB_URI = TEST_MONGO_URI;
    process.env.REDIS_KEY_PREFIX = database;
    process.env.REDIS_URL =
      process.env.TEST_REDIS_URL || "redis://127.0.0.1:6379";
    process.env.SESSION_SECRET = randomBytes(32).toString("hex");
    resetEnvCacheForTests();
    await connectToDatabase(TEST_MONGO_URI);
  });

  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      mongoose.connection.name === database
    ) {
      await mongoose.connection.dropDatabase();
    }
    await disconnectRedis();
    await disconnectDatabase();
  });

  it("seeds twice idempotently with stable counts and zero duplicate records", async () => {
    const first = await runSeed({
      mongoUri: TEST_MONGO_URI,
      skipRedisInvalidation: true,
    });
    const question = await QuestionModel.findOne().orFail();
    const manual = await DiscussionModel.create({
      questionId: question._id,
      anonymousSessionId: "reader",
      displayName: "Reader",
      message: "A manual note.",
    });
    const snapshot = async () => {
      const db = mongoose.connection.db!;
      const names = (await db.listCollections().toArray())
        .map((c) => c.name)
        .sort();
      return Promise.all(
        names.map(async (name) => [
          name,
          (await db.collection(name).distinct("_id")).map(String).sort(),
        ]),
      );
    };
    const original = await snapshot();
    const second = await runSeed({
      mongoUri: TEST_MONGO_URI,
      skipRedisInvalidation: true,
    });

    expect(first.counts.categories).toBe(10);
    expect(first.counts.topics).toBe(55);
    expect(first.counts.questions).toBe(570);
    expect(first.counts.tests).toBe(22);
    expect(first.counts.articles).toBe(32);
    expect(first.counts.discussions).toBe(60);

    expect(second.counts).toEqual({
      ...first.counts,
      discussions: first.counts.discussions + 1,
    });
    expect(await snapshot()).toEqual(original);
    expect((await DiscussionModel.findById(manual._id).orFail()).message).toBe(
      "A manual note.",
    );
    const client = mongoose.connection.getClient();
    await Promise.all([connectToDatabase(), connectToDatabase()]);
    expect(mongoose.connection.getClient()).toBe(client);
    const { _id, ...duplicate } = question.toObject();
    await expect(QuestionModel.create(duplicate)).rejects.toMatchObject({
      code: 11000,
    });
  });

  it("selects the advertised number from the right category for every test", async () => {
    const tests = await TestModel.find().lean();
    for (const test of tests) {
      const selected = await testService.selectQuestionsForTest(test);
      expect(new Set(selected.map((q) => String(q._id))).size).toBe(
        test.questionCount,
      );
      if (test.slug === "arithmetic-aptitude-quick-drill")
        expect(new Set(selected.map((q) => String(q.topicId))).size).toBe(3);
    }
    const random = tests.find((t) => t.selectionMode === "random")!;
    await expect(
      testService.selectQuestionsForTest({
        ...random,
        categoryId: new mongoose.Types.ObjectId(),
      }),
    ).rejects.toThrow(/active topics/);
  });

  it("enforces a fixed request budget", async () => {
    const call = () =>
      enforceRateLimit(new Request("http://localhost"), "budget", {
        maxRequests: 1,
      });
    await call();
    await expect(call()).rejects.toMatchObject({ statusCode: 429 });
  });

  it("enforces category -> topic relationships and zero answer leakage in question listings", async () => {
    const categories = await categoryService.listCategories();
    expect(categories.length).toBe(10);

    const arith = await categoryService.getCategoryBySlug(
      "arithmetic-aptitude",
    );
    expect(arith.topics.length).toBe(10);

    const pctTopic = arith.topics.find((t) => t.slug === "percentage")!;
    const topicDetail = await topicService.getTopicById(pctTopic.id);
    expect(topicDetail.formulas.length).toBeGreaterThan(0);

    const page1 = await questionService.listQuestions({
      topicId: pctTopic.id,
      page: 1,
      limit: 5,
    });
    expect(page1.items.length).toBe(5);
    expect(page1.meta.total).toBe(12);
    expect(page1.meta.totalPages).toBe(3);

    const pages = await Promise.all(
      [2, 3].map((page) =>
        questionService.listQuestions({ topicId: pctTopic.id, page, limit: 5 }),
      ),
    );
    expect(
      new Set([page1, ...pages].flatMap((p) => p.items.map((q) => q.id))).size,
    ).toBe(12);
    for (const q of page1.items) {
      const asRecord = q as unknown as Record<string, unknown>;
      expect(asRecord.correctOptionId).toBeUndefined();
      expect(asRecord.explanation).toBeUndefined();
    }

    const qDoc = await QuestionModel.findById(page1.items[0]!.id).lean().exec();
    const checkCorrect = await questionService.checkAnswer(
      page1.items[0]!.id,
      qDoc!.correctOptionId,
    );
    expect(checkCorrect.isCorrect).toBe(true);
    expect(checkCorrect.explanation.length).toBeGreaterThan(10);

    await expect(
      questionService.checkAnswer(page1.items[0]!.id, "nonexistent"),
    ).rejects.toThrow();

    const exp = await questionService.getExplanation(page1.items[0]!.id);
    expect(exp.correctOptionId).toBe(qDoc!.correctOptionId);
  });

  it("runs complete online test lifecycle: ownership, persistence, idempotent submit & expiration", async () => {
    const ownerSession = "11111111111111111111111111111111";
    const otherSession = "22222222222222222222222222222222";

    const attempt = await testService.startTestAttempt(
      "arithmetic-aptitude-quick-drill",
      ownerSession,
    );
    expect(attempt.questions.length).toBe(10);
    expect(
      (attempt as unknown as Record<string, unknown>).gradingSnapshot,
    ).toBeUndefined();

    // Unauthorized & Forbidden ownership checks
    await expect(attemptService.getAttempt(attempt.id, null)).rejects.toThrow(
      /Session cookie/,
    );
    await expect(
      attemptService.getAttempt(attempt.id, otherSession),
    ).rejects.toThrow(/permission/);

    // Invalid question membership rejected
    await expect(
      attemptService.saveAnswer({
        attemptId: attempt.id,
        sessionId: ownerSession,
        questionId: new mongoose.Types.ObjectId().toString(),
        selectedOptionId: "a",
      }),
    ).rejects.toThrow(/does not belong/);

    // Save, update, clear answer
    const q0 = attempt.questions[0]!;
    const q1 = attempt.questions[1]!;
    const qDoc0 = await QuestionModel.findById(q0.questionId).lean().exec();

    const afterSave = await attemptService.saveAnswer({
      attemptId: attempt.id,
      sessionId: ownerSession,
      questionId: q0.questionId,
      selectedOptionId: qDoc0!.correctOptionId,
    });
    expect(afterSave.selectedAnswers[q0.questionId]).toBe(
      qDoc0!.correctOptionId,
    );

    await attemptService.saveAnswer({
      attemptId: attempt.id,
      sessionId: ownerSession,
      questionId: q1.questionId,
      selectedOptionId: q1.options[0]!.id,
    });
    const afterClear = await attemptService.saveAnswer({
      attemptId: attempt.id,
      sessionId: ownerSession,
      questionId: q1.questionId,
      selectedOptionId: null,
    });
    expect(afterClear.selectedAnswers[q1.questionId]).toBeUndefined();

    const edit = {
      attemptId: attempt.id,
      sessionId: ownerSession,
      questionId: q1.questionId,
    };
    await attemptService.saveAnswer({
      ...edit,
      selectedOptionId: null,
      version: 2,
    });
    await expect(
      attemptService.saveAnswer({
        ...edit,
        selectedOptionId: q1.options[0]!.id,
        version: 1,
      }),
    ).rejects.toThrow();
    const restored = await attemptService.getAttempt(attempt.id, ownerSession);
    expect(restored.answerVersions?.[q1.questionId]).toBe(2);
    expect(restored.selectedAnswers[q1.questionId]).toBeUndefined();
    // Result blocked before submit
    await expect(
      attemptService.getAttemptResult(attempt.id, ownerSession),
    ).rejects.toThrow(/Submit/);

    // Idempotent duplicate submissions
    const [res1, res2] = await Promise.all([
      attemptService.submitAttempt(attempt.id, ownerSession),
      attemptService.submitAttempt(attempt.id, ownerSession),
    ]);
    expect(res1.status).toBe("submitted");
    expect(res1.accuracy).toBe(100);
    expect(res1.attemptedCount).toBe(1);
    expect(res1.correctCount).toBe(1);
    expect(res1.unansweredCount).toBe(9);
    expect(res2.score).toBe(res1.score);
    expect(res2.submittedAt).toBe(res1.submittedAt);

    // Reject post-submission edits
    await expect(
      attemptService.saveAnswer({
        attemptId: attempt.id,
        sessionId: ownerSession,
        questionId: q0.questionId,
        selectedOptionId: q0.options[0]!.id,
      }),
    ).rejects.toThrow(/finalized/);

    // Expiration test: force expiresAt into past on a new random test attempt
    const randAttempt = await testService.startTestAttempt(
      "arithmetic-full-mock-test",
      ownerSession,
    );
    const rq0 = randAttempt.questions[0]!;
    const rqDoc = await QuestionModel.findById(rq0.questionId).lean().exec();
    await attemptService.saveAnswer({
      attemptId: randAttempt.id,
      sessionId: ownerSession,
      questionId: rq0.questionId,
      selectedOptionId: rqDoc!.correctOptionId,
    });

    await TestAttemptModel.updateOne(
      { _id: randAttempt.id },
      { $set: { expiresAt: new Date(Date.now() - 5000) } },
    ).exec();

    // Attempting to edit after expiry finalizes automatically and rejects change
    await expect(
      attemptService.saveAnswer({
        attemptId: randAttempt.id,
        sessionId: ownerSession,
        questionId: rq0.questionId,
        selectedOptionId: null,
      }),
    ).rejects.toThrow(/expired/);

    const expiredResult = await attemptService.getAttemptResult(
      randAttempt.id,
      ownerSession,
    );
    expect(expiredResult.status).toBe("expired");
    expect(expiredResult.correctCount).toBe(1);
  });

  it("handles discussions with nested replies and safe DTOs", async () => {
    const q = await QuestionModel.findOne({ seedKey: "arith-pct-1" })
      .lean()
      .exec();
    const root = await discussionService.createDiscussion({
      questionId: q!._id.toString(),
      anonymousSessionId: "test-session-disc",
      displayName: "Tester",
      message: "Helpful step-by-step trick.",
    });
    expect(
      (root as unknown as Record<string, unknown>).anonymousSessionId,
    ).toBeUndefined();

    const reply = await discussionService.createDiscussion({
      questionId: q!._id.toString(),
      anonymousSessionId: "test-session-disc-2",
      displayName: "Reviewer",
      message: "Thanks for sharing this shortcut!",
      parentId: root.id,
    });
    expect(reply.parentId).toBe(root.id);

    const list = await discussionService.listDiscussions(
      q!._id.toString(),
      1,
      20,
    );
    expect(
      list.items.find((item) => item.id === root.id)?.replies?.[0]?.id,
    ).toBe(reply.id);
  });

  it("supports normalized search and safely escapes regex input", async () => {
    const res = await searchService.search({
      q: "percentage",
      type: "all",
      page: 1,
      limit: 10,
    });
    expect(res.meta.total).toBeGreaterThan(0);

    const categories = await searchService.search({
      q: "arithmetic",
      type: "categories",
      page: 1,
      limit: 10,
    });
    expect(categories.data.items[0]?.href).toBe(
      "/practice/arithmetic-aptitude",
    );
    const questions = await searchService.search({
      q: "percentage",
      type: "questions",
      page: 2,
      limit: 5,
    });
    expect(questions.data.items.length).toBeGreaterThan(0);
    expect(JSON.stringify(questions)).not.toMatch(
      /correctOptionId|gradingSnapshot|explanation/,
    );
    expect(questions.data.items[0]?.href).toContain("?question=");
    const safe = await searchService.search({
      q: "C++ (test).*[",
      type: "all",
      page: 1,
      limit: 10,
    });
    expect(safe.data.items).toBeInstanceOf(Array);
  });

  it.skipIf(!process.env.TEST_REDIS_URL)(
    "checks live Redis reuse, expiry, hit, miss and invalidation",
    async () => {
      expect((await checkRedisHealth()).status).toBe("up");
      const client = await getRedisClient();
      expect(client).not.toBeNull();
      expect(await getRedisClient()).toBe(client);
      const testCache = new CacheService({
        keyPrefix: database,
        clientProvider: async () => client,
      });

      const miss = await testCache.getOrSet(
        "categories",
        "cat:itest",
        30,
        async () => ({ v: 1 }),
      );
      expect(miss.cacheStatus).toBe("miss");
      const hit = await testCache.getOrSet(
        "categories",
        "cat:itest",
        30,
        async () => ({ v: 2 }),
      );
      expect(hit.cacheStatus).toBe("hit");
      expect(hit.value).toEqual({ v: 1 });

      await testCache.getOrSet("categories", "short", 1, async () => 1);
      const short = await testCache.buildKey("categories", "short");
      expect(await client!.pttl(short)).toBeGreaterThan(0);
      await expect.poll(() => client!.exists(short), { timeout: 5000 }).toBe(0);
      await testCache.invalidateNamespace("categories");
      const afterInv = await testCache.getOrSet(
        "categories",
        "cat:itest",
        30,
        async () => ({
          v: 3,
        }),
      );
      expect(afterInv.cacheStatus).toBe("miss");
      expect(afterInv.value).toEqual({ v: 3 });
    },
  );
});
