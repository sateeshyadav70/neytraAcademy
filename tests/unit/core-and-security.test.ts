import crypto from "crypto";
import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { buildSeedDataset } from "../../backend/scripts/seed/build-dataset";
import { validateSeedDataset } from "../../backend/scripts/seed/validators/dataset-validator";
import { getEnv, resetEnvCacheForTests } from "@/config/env";
import { normalizeError, ValidationError } from "@/lib/errors";
import {
  generateSessionId,
  parseCookieHeader,
  verifySessionCookieValue,
} from "@/lib/security/session";
import { escapeRegex, normalizeSearchQuery } from "@/lib/utils";
import { objectIdSchema } from "@/lib/validation";
import { mapAttemptToActiveDTO } from "@/modules/attempt/mapper";
import { calculateGrade } from "@/modules/attempt/service";
import type { TestAttemptDocument } from "@/modules/attempt/types";
import { mapDiscussionToDTO } from "@/modules/discussion/mapper";
import { createDiscussionBodySchema } from "@/modules/discussion/validation";
import { mapQuestionToPublicDTO } from "@/modules/question/mapper";
import type { QuestionDocument } from "@/modules/question/types";

describe("Unit: Core Validation, Security & Business Logic", () => {
  it("validates environment configuration with Zod", () => {
    resetEnvCacheForTests();
    const env = getEnv();
    expect(env.REDIS_KEY_PREFIX).toBeTruthy();
    expect(env.MONGODB_URI.startsWith("mongodb")).toBe(true);
    expect(env.REDIS_URL.startsWith("redis")).toBe(true);
  });

  it("validates ObjectIds strictly and rejects injection strings", () => {
    const validId = new mongoose.Types.ObjectId().toString();
    expect(objectIdSchema.safeParse(validId).success).toBe(true);
    expect(objectIdSchema.safeParse("not-an-id").success).toBe(false);
    expect(objectIdSchema.safeParse('{"$ne": 1}').success).toBe(false);
  });

  it("escapes regex metacharacters for safe search", () => {
    const escaped = escapeRegex("C++ (2026) [test].*?");
    expect(escaped).toBe("C\\+\\+ \\(2026\\) \\[test\\]\\.\\*\\?");
    expect(normalizeSearchQuery("  Time   and   Work  ")).toBe("time and work");
  });

  it("normalizes Zod and Mongoose errors consistently", () => {
    const err = normalizeError(new ValidationError("Bad input", [{ path: "q", message: "too short" }]));
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");

    const dup = normalizeError({ code: 11000, message: "E11000 duplicate key" });
    expect(dup.statusCode).toBe(409);
    expect(dup.code).toBe("CONFLICT");
  });

  it("signs and verifies HMAC anonymous session cookies and rejects tampering", () => {
    const sid = generateSessionId();
    const secret = getEnv().SESSION_SECRET;
    const sig = crypto.createHmac("sha256", secret).update(sid).digest("hex");
    const validCookie = `${sid}.${sig}`;

    expect(verifySessionCookieValue(validCookie)).toBe(sid);
    expect(verifySessionCookieValue(`${sid}.${"a".repeat(64)}`)).toBeNull();
    expect(verifySessionCookieValue("malformed")).toBeNull();
    expect(parseCookieHeader(`foo=bar; prepbix_sid=${encodeURIComponent(validCookie)}`, "prepbix_sid")).toBe(
      validCookie
    );
  });

  it("prevents answer leakage in public Question DTO mapping", () => {
    const raw: QuestionDocument = {
      _id: new mongoose.Types.ObjectId(),
      topicId: new mongoose.Types.ObjectId(),
      seedKey: "secret-seed-key",
      questionText: "What is 2 + 2?",
      questionType: "single_choice",
      options: [
        { id: "a", text: "3" },
        { id: "b", text: "4" },
      ],
      correctOptionId: "b",
      explanation: "Because 2 + 2 equals 4.",
      difficulty: "easy",
      tags: ["math"],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const dto = mapQuestionToPublicDTO(raw) as unknown as Record<string, unknown>;
    expect(dto.correctOptionId).toBeUndefined();
    expect(dto.explanation).toBeUndefined();
    expect(dto.seedKey).toBeUndefined();
    expect(dto.questionText).toBe("What is 2 + 2?");
  });

  it("prevents gradingSnapshot leakage in active Attempt DTO mapping", () => {
    const attempt: TestAttemptDocument = {
      _id: new mongoose.Types.ObjectId(),
      anonymousSessionId: "a".repeat(32),
      testId: new mongoose.Types.ObjectId(),
      testSlug: "sample-test",
      testTitle: "Sample Test",
      marksPerQuestion: 2,
      negativeMarking: 0.5,
      totalMarks: 2,
      durationSeconds: 600,
      questionsSnapshot: [
        {
          questionId: new mongoose.Types.ObjectId().toString(),
          order: 1,
          questionText: "Sample?",
          questionType: "single_choice",
          options: [
            { id: "a", text: "Yes" },
            { id: "b", text: "No" },
          ],
          difficulty: "easy",
        },
      ],
      gradingSnapshot: [
        {
          questionId: "q1",
          optionIds: ["a", "b"],
          correctOptionId: "a",
          explanation: "Secret explanation",
        },
      ],
      selectedAnswers: {},
      startedAt: new Date("2026-12-24T10:00:00Z"),
      expiresAt: new Date("2026-12-24T10:10:00Z"),
      submittedAt: null,
      status: "in_progress",
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 1,
      score: 0,
      percentage: 0,
      timeTakenSeconds: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const dto = mapAttemptToActiveDTO(attempt, new Date("2026-12-24T10:02:00Z")) as unknown as Record<string, unknown>;
    expect(dto.gradingSnapshot).toBeUndefined();
    expect(dto.anonymousSessionId).toBeUndefined();
    expect(dto.remainingSeconds).toBe(480);
  });

  it("calculates scores accurately with negative marking", () => {
    const grade = calculateGrade({
      gradingSnapshot: [
        { questionId: "q1", optionIds: ["a", "b"], correctOptionId: "a", explanation: "e1" },
        { questionId: "q2", optionIds: ["a", "b"], correctOptionId: "b", explanation: "e2" },
        { questionId: "q3", optionIds: ["a", "b"], correctOptionId: "a", explanation: "e3" },
        { questionId: "q4", optionIds: ["a", "b"], correctOptionId: "b", explanation: "e4" },
      ],
      selectedAnswers: {
        q1: "a", // correct (+2)
        q2: "a", // wrong (-0.5)
        q3: "a", // correct (+2)
        // q4 unanswered (0)
      },
      marksPerQuestion: 2,
      negativeMarking: 0.5,
      totalMarks: 8,
    });

    expect(grade).toEqual({
      correctCount: 2,
      incorrectCount: 1,
      unansweredCount: 1,
      score: 3.5,
      percentage: 43.75,
    });
  });

  it("validates discussions and strips anonymousSessionId from DTO", () => {
    expect(
      createDiscussionBodySchema.safeParse({ displayName: "A", message: "Hi" }).success
    ).toBe(false);
    expect(
      createDiscussionBodySchema.safeParse({ displayName: "Ananya", message: "Great shortcut!" })
        .success
    ).toBe(true);

    const dto = mapDiscussionToDTO({
      _id: new mongoose.Types.ObjectId(),
      questionId: new mongoose.Types.ObjectId(),
      anonymousSessionId: "private-sid",
      displayName: "Ananya",
      message: "Nice explanation",
      parentId: null,
      status: "approved",
      createdAt: new Date(),
      updatedAt: new Date(),
    }) as unknown as Record<string, unknown>;
    expect(dto.anonymousSessionId).toBeUndefined();
  });

  it("validates the entire original seed dataset invariants and target counts", () => {
    const dataset = buildSeedDataset();
    const report = validateSeedDataset(dataset);
    expect(report.valid).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.stats.categories).toBeGreaterThanOrEqual(10);
    expect(report.stats.topics).toBeGreaterThanOrEqual(50);
    expect(report.stats.questions).toBeGreaterThanOrEqual(500);
    expect(report.stats.tests).toBeGreaterThanOrEqual(20);
    expect(report.stats.articles).toBeGreaterThanOrEqual(30);
    expect(report.stats.discussions).toBeGreaterThanOrEqual(40);
  });
});
