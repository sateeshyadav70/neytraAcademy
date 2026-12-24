import type {
  ActiveAttemptDTO,
  AttemptQuestionReviewDTO,
  AttemptResultDTO,
  TestAttemptDocument,
} from "./types";

function normalizeSelectedAnswers(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object") return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string" && v.length > 0) {
      result[k] = v;
    }
  }
  return result;
}

/** NEVER includes gradingSnapshot, correctOptionId, or explanation. */
export function mapAttemptToActiveDTO(
  doc: TestAttemptDocument,
  serverNow: Date = new Date(),
): ActiveAttemptDTO {
  const remainingMs = Math.max(0, new Date(doc.expiresAt).getTime() - serverNow.getTime());
  return {
    id: doc._id.toString(),
    testId: doc.testId.toString(),
    testSlug: doc.testSlug,
    testTitle: doc.testTitle,
    status: doc.status,
    startedAt: new Date(doc.startedAt).toISOString(),
    expiresAt: new Date(doc.expiresAt).toISOString(),
    serverNow: serverNow.toISOString(),
    remainingSeconds: doc.status === "in_progress" ? Math.ceil(remainingMs / 1000) : 0,
    durationSeconds: doc.durationSeconds,
    marksPerQuestion: doc.marksPerQuestion,
    negativeMarking: doc.negativeMarking,
    totalMarks: doc.totalMarks,
    questions: doc.questionsSnapshot.map((q) => ({
      questionId: q.questionId,
      order: q.order,
      questionText: q.questionText,
      questionType: q.questionType,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
      difficulty: q.difficulty,
      ...(q.codeSnippet ? { codeSnippet: q.codeSnippet } : {}),
      ...(q.tableData ? { tableData: q.tableData } : {}),
    })),
    answerVersions: doc.answerVersions ?? {},
    selectedAnswers: normalizeSelectedAnswers(doc.selectedAnswers),
  };
}

export function mapAttemptToResultDTO(doc: TestAttemptDocument): AttemptResultDTO {
  const selected = normalizeSelectedAnswers(doc.selectedAnswers);
  const gradingById = new Map(doc.gradingSnapshot.map((g) => [g.questionId, g]));

  const review: AttemptQuestionReviewDTO[] = doc.questionsSnapshot.map((q) => {
    const grading = gradingById.get(q.questionId);
    const chosen = selected[q.questionId] ?? null;
    const isUnanswered = chosen === null;
    const isCorrect = !isUnanswered && grading !== undefined && chosen === grading.correctOptionId;

    return {
      questionId: q.questionId,
      order: q.order,
      questionText: q.questionText,
      questionType: q.questionType,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
      difficulty: q.difficulty,
      ...(q.codeSnippet ? { codeSnippet: q.codeSnippet } : {}),
      ...(q.tableData ? { tableData: q.tableData } : {}),
      selectedOptionId: chosen,
      correctOptionId: grading?.correctOptionId ?? "",
      isCorrect,
      isUnanswered,
      explanation: grading?.explanation ?? "",
    };
  });

  return {
    id: doc._id.toString(),
    testId: doc.testId.toString(),
    testSlug: doc.testSlug,
    testTitle: doc.testTitle,
    status: doc.status,
    startedAt: new Date(doc.startedAt).toISOString(),
    expiresAt: new Date(doc.expiresAt).toISOString(),
    submittedAt: doc.submittedAt ? new Date(doc.submittedAt).toISOString() : null,
    durationSeconds: doc.durationSeconds,
    timeTakenSeconds: doc.timeTakenSeconds,
    totalQuestions: doc.questionsSnapshot.length,
    correctCount: doc.correctCount,
    incorrectCount: doc.incorrectCount,
    unansweredCount: doc.unansweredCount,
    marksPerQuestion: doc.marksPerQuestion,
    negativeMarking: doc.negativeMarking,
    totalMarks: doc.totalMarks,
    score: doc.score,
    percentage: doc.percentage,
    attemptedCount: doc.correctCount + doc.incorrectCount,
    accuracy:
      Math.round((doc.correctCount * 10000) / Math.max(1, doc.correctCount + doc.incorrectCount)) /
      100,
    review,
  };
}
