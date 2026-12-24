import mongoose from "mongoose";
import type { AttemptStatus } from "@/lib/constants";
import { TestAttemptModel } from "./model";
import type { AttemptGradingSnapshot, AttemptQuestionSnapshot, TestAttemptDocument } from "./types";

export class AttemptRepository {
  async create(input: {
    anonymousSessionId: string;
    testId: mongoose.Types.ObjectId;
    testSlug: string;
    testTitle: string;
    marksPerQuestion: number;
    negativeMarking: number;
    totalMarks: number;
    durationSeconds: number;
    questionsSnapshot: AttemptQuestionSnapshot[];
    gradingSnapshot: AttemptGradingSnapshot[];
    startedAt: Date;
    expiresAt: Date;
  }): Promise<TestAttemptDocument> {
    const created = await TestAttemptModel.create({
      ...input,
      selectedAnswers: {},
      status: "in_progress",
      submittedAt: null,
    });
    return created.toObject() as TestAttemptDocument;
  }

  async findById(id: string): Promise<TestAttemptDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return TestAttemptModel.findById(id).lean<TestAttemptDocument | null>().exec();
  }

  async setAnswerIfActive(params: {
    attemptId: string;
    sessionId: string;
    questionId: string;
    selectedOptionId: string | null;
    version?: number;
    now: Date;
  }): Promise<TestAttemptDocument | null> {
    const key = `selectedAnswers.${params.questionId}`;
    const versionKey = "answerVersions." + params.questionId;
    const update = {
      $set: {
        ...(params.version ? { [versionKey]: params.version } : {}),
        ...(params.selectedOptionId === null ? {} : { [key]: params.selectedOptionId }),
      },
      ...(params.selectedOptionId === null ? { $unset: { [key]: "" } } : {}),
    };
    return TestAttemptModel.findOneAndUpdate(
      {
        _id: params.attemptId,
        anonymousSessionId: params.sessionId,
        status: "in_progress",
        expiresAt: { $gt: params.now },
        ...(params.version
          ? {
              $or: [
                { [versionKey]: { $exists: false } },
                { [versionKey]: { $lt: params.version } },
              ],
            }
          : {}),
      },
      update,
      { new: true },
    )
      .lean<TestAttemptDocument | null>()
      .exec();
  }

  async finalizeAtomically(params: {
    attemptId: string;
    sessionId: string;
    status: Extract<AttemptStatus, "submitted" | "expired">;
    submittedAt: Date;
    selectedAnswers: Record<string, string>;
    correctCount: number;
    incorrectCount: number;
    unansweredCount: number;
    score: number;
    percentage: number;
    timeTakenSeconds: number;
  }): Promise<TestAttemptDocument | null> {
    return TestAttemptModel.findOneAndUpdate(
      {
        _id: params.attemptId,
        anonymousSessionId: params.sessionId,
        status: "in_progress",
        selectedAnswers: params.selectedAnswers,
      },
      {
        $set: {
          status: params.status,
          submittedAt: params.submittedAt,
          correctCount: params.correctCount,
          incorrectCount: params.incorrectCount,
          unansweredCount: params.unansweredCount,
          score: params.score,
          percentage: params.percentage,
          timeTakenSeconds: params.timeTakenSeconds,
        },
      },
      { new: true },
    )
      .lean<TestAttemptDocument | null>()
      .exec();
  }
}

export const attemptRepository = new AttemptRepository();
