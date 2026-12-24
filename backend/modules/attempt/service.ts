import { connectToDatabase } from "@/lib/database/mongoose";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "@/lib/errors";
import type { QuestionDocument } from "@/modules/question/types";
import type { TestDocument } from "@/modules/test/types";
import { mapAttemptToActiveDTO, mapAttemptToResultDTO } from "./mapper";
import { attemptRepository } from "./repository";
import type {
  ActiveAttemptDTO,
  AttemptGradingSnapshot,
  AttemptQuestionSnapshot,
  AttemptResultDTO,
  TestAttemptDocument,
} from "./types";

export interface GradeSummary {
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  score: number;
  percentage: number;
}

/** Pure, deterministic server-side grading function. */
export function calculateGrade(params: {
  gradingSnapshot: AttemptGradingSnapshot[];
  selectedAnswers: Record<string, string | undefined>;
  marksPerQuestion: number;
  negativeMarking: number;
  totalMarks: number;
}): GradeSummary {
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  for (const item of params.gradingSnapshot) {
    const selected = params.selectedAnswers[item.questionId];
    if (!selected) {
      unansweredCount += 1;
    } else if (selected === item.correctOptionId) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }
  }

  const rawScore = correctCount * params.marksPerQuestion - incorrectCount * params.negativeMarking;
  const score = Math.round(rawScore * 100) / 100;
  const percentage =
    params.totalMarks > 0 ? Math.max(0, Math.round((score / params.totalMarks) * 10000) / 100) : 0;

  return {
    correctCount,
    incorrectCount,
    unansweredCount,
    score,
    percentage,
  };
}

export class AttemptService {
  private assertOwnership(
    attempt: TestAttemptDocument | null,
    sessionId: string | null,
  ): TestAttemptDocument {
    if (!attempt) {
      throw new NotFoundError("Test attempt was not found");
    }
    if (!sessionId) {
      throw new UnauthorizedError("Session cookie is required to access this test attempt");
    }
    if (attempt.anonymousSessionId !== sessionId) {
      throw new ForbiddenError("You do not have permission to access this test attempt");
    }
    return attempt;
  }

  async createAttempt(params: {
    test: TestDocument;
    questions: QuestionDocument[];
    sessionId: string;
    now?: Date;
  }): Promise<ActiveAttemptDTO> {
    const startedAt = params.now ?? new Date();
    const expiresAt = new Date(startedAt.getTime() + params.test.durationSeconds * 1000);

    const questionsSnapshot: AttemptQuestionSnapshot[] = params.questions.map((q, idx) => ({
      questionId: q._id.toString(),
      order: idx + 1,
      questionText: q.questionText,
      questionType: q.questionType,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
      difficulty: q.difficulty,
      ...(q.codeSnippet
        ? { codeSnippet: { language: q.codeSnippet.language, code: q.codeSnippet.code } }
        : {}),
      ...(q.tableData
        ? {
            tableData: {
              ...(q.tableData.caption ? { caption: q.tableData.caption } : {}),
              headers: [...q.tableData.headers],
              rows: q.tableData.rows.map((r) => [...r]),
            },
          }
        : {}),
    }));

    const gradingSnapshot: AttemptGradingSnapshot[] = params.questions.map((q) => ({
      questionId: q._id.toString(),
      optionIds: q.options.map((o) => o.id),
      correctOptionId: q.correctOptionId,
      explanation: q.explanation,
    }));

    const totalMarks =
      Math.round(questionsSnapshot.length * params.test.marksPerQuestion * 100) / 100;

    const created = await attemptRepository.create({
      anonymousSessionId: params.sessionId,
      testId: params.test._id,
      testSlug: params.test.slug,
      testTitle: params.test.title,
      marksPerQuestion: params.test.marksPerQuestion,
      negativeMarking: params.test.negativeMarking,
      totalMarks,
      durationSeconds: params.test.durationSeconds,
      questionsSnapshot,
      gradingSnapshot,
      startedAt,
      expiresAt,
    });

    return mapAttemptToActiveDTO(created, startedAt);
  }

  private async finalizeAttemptInternal(
    attempt: TestAttemptDocument,
    sessionId: string,
    targetStatus: "submitted" | "expired",
    now: Date,
  ): Promise<TestAttemptDocument> {
    if (attempt.status !== "in_progress") {
      return attempt;
    }

    const grade = calculateGrade({
      gradingSnapshot: attempt.gradingSnapshot,
      selectedAnswers: (attempt.selectedAnswers ?? {}) as Record<string, string | undefined>,
      marksPerQuestion: attempt.marksPerQuestion,
      negativeMarking: attempt.negativeMarking,
      totalMarks: attempt.totalMarks,
    });

    const effectiveSubmittedAt =
      now.getTime() > new Date(attempt.expiresAt).getTime() ? new Date(attempt.expiresAt) : now;

    const timeTakenSeconds = Math.max(
      0,
      Math.min(
        attempt.durationSeconds,
        Math.round((effectiveSubmittedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000),
      ),
    );

    const updated = await attemptRepository.finalizeAtomically({
      attemptId: attempt._id.toString(),
      sessionId,
      status: targetStatus,
      submittedAt: effectiveSubmittedAt,
      selectedAnswers: attempt.selectedAnswers ?? {},
      ...grade,
      timeTakenSeconds,
    });

    if (updated) {
      return updated;
    }

    // Another concurrent request finalized this attempt first — re-read idempotently.
    const latest = await attemptRepository.findById(attempt._id.toString());
    if (!latest) {
      throw new NotFoundError("Test attempt was not found");
    }
    if (latest.status === "in_progress")
      return this.finalizeAttemptInternal(latest, sessionId, targetStatus, now);
    return latest;
  }

  private async ensureFinalizedIfExpired(
    attempt: TestAttemptDocument,
    sessionId: string,
    now: Date,
  ): Promise<TestAttemptDocument> {
    if (
      attempt.status === "in_progress" &&
      now.getTime() >= new Date(attempt.expiresAt).getTime()
    ) {
      return this.finalizeAttemptInternal(attempt, sessionId, "expired", now);
    }
    return attempt;
  }

  async getAttempt(
    attemptId: string,
    sessionId: string | null,
    now: Date = new Date(),
  ): Promise<ActiveAttemptDTO> {
    await connectToDatabase();
    const raw = this.assertOwnership(await attemptRepository.findById(attemptId), sessionId);
    const current = await this.ensureFinalizedIfExpired(raw, sessionId!, now);
    return mapAttemptToActiveDTO(current, now);
  }

  async saveAnswer(params: {
    attemptId: string;
    sessionId: string | null;
    questionId: string;
    selectedOptionId: string | null;
    version?: number;
    now?: Date;
  }): Promise<ActiveAttemptDTO> {
    const now = params.now ?? new Date();
    await connectToDatabase();
    const attempt = this.assertOwnership(
      await attemptRepository.findById(params.attemptId),
      params.sessionId,
    );

    if (attempt.status !== "in_progress") {
      throw new ConflictError("Cannot update answers after the test has been finalized");
    }

    if (now.getTime() >= new Date(attempt.expiresAt).getTime()) {
      await this.finalizeAttemptInternal(attempt, params.sessionId!, "expired", now);
      throw new ConflictError(
        "Test time has expired. Your latest saved answers have been submitted.",
      );
    }

    const questionMeta = attempt.gradingSnapshot.find((g) => g.questionId === params.questionId);
    if (!questionMeta) {
      throw new BadRequestError("Question does not belong to this test attempt");
    }

    if (
      params.selectedOptionId !== null &&
      !questionMeta.optionIds.includes(params.selectedOptionId)
    ) {
      throw new BadRequestError("Selected option does not belong to this question");
    }

    const updated = await attemptRepository.setAnswerIfActive({
      attemptId: params.attemptId,
      sessionId: params.sessionId!,
      questionId: params.questionId,
      selectedOptionId: params.selectedOptionId,
      version: params.version,
      now,
    });

    if (!updated) {
      // Check if expired or submitted concurrently
      const latest = await attemptRepository.findById(params.attemptId);
      if (latest) {
        await this.ensureFinalizedIfExpired(latest, params.sessionId!, now);
      }
      throw new ConflictError("Attempt is no longer accepting answer updates");
    }

    return mapAttemptToActiveDTO(updated, now);
  }

  async submitAttempt(
    attemptId: string,
    sessionId: string | null,
    now: Date = new Date(),
  ): Promise<AttemptResultDTO> {
    await connectToDatabase();
    const attempt = this.assertOwnership(await attemptRepository.findById(attemptId), sessionId);

    if (attempt.status !== "in_progress") {
      // Idempotent return
      return mapAttemptToResultDTO(attempt);
    }

    const targetStatus =
      now.getTime() >= new Date(attempt.expiresAt).getTime() ? "expired" : "submitted";

    const finalized = await this.finalizeAttemptInternal(attempt, sessionId!, targetStatus, now);
    return mapAttemptToResultDTO(finalized);
  }

  async getAttemptResult(
    attemptId: string,
    sessionId: string | null,
    now: Date = new Date(),
  ): Promise<AttemptResultDTO> {
    await connectToDatabase();
    const raw = this.assertOwnership(await attemptRepository.findById(attemptId), sessionId);
    const current = await this.ensureFinalizedIfExpired(raw, sessionId!, now);

    if (current.status === "in_progress") {
      throw new ConflictError("Submit the test attempt before viewing final results");
    }

    return mapAttemptToResultDTO(current);
  }
}

export const attemptService = new AttemptService();
