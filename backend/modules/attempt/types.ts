import type { Types } from "mongoose";
import type { AttemptStatus, DifficultyLevel, QuestionType } from "@/lib/constants";
import type {
  QuestionCodeSnippet,
  QuestionOption,
  QuestionTableData,
} from "@/modules/question/types";

export interface AttemptQuestionSnapshot {
  questionId: string;
  order: number;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  difficulty: DifficultyLevel;
  codeSnippet?: QuestionCodeSnippet;
  tableData?: QuestionTableData;
}

/** Private immutable grading record — NEVER returned during an active attempt. */
export interface AttemptGradingSnapshot {
  questionId: string;
  optionIds: string[];
  correctOptionId: string;
  explanation: string;
}

export interface TestAttemptDocument {
  _id: Types.ObjectId;
  anonymousSessionId: string;
  testId: Types.ObjectId;
  testSlug: string;
  testTitle: string;
  marksPerQuestion: number;
  negativeMarking: number;
  totalMarks: number;
  durationSeconds: number;
  questionsSnapshot: AttemptQuestionSnapshot[];
  gradingSnapshot: AttemptGradingSnapshot[];
  selectedAnswers: Record<string, string>;
  answerVersions?: Record<string, number>;
  startedAt: Date;
  expiresAt: Date;
  submittedAt: Date | null;
  status: AttemptStatus;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  score: number;
  percentage: number;
  timeTakenSeconds: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Safe public view of an active or finalized attempt — NEVER exposes gradingSnapshot. */
export interface ActiveAttemptDTO {
  id: string;
  testId: string;
  testSlug: string;
  testTitle: string;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string;
  serverNow: string;
  remainingSeconds: number;
  durationSeconds: number;
  marksPerQuestion: number;
  negativeMarking: number;
  totalMarks: number;
  questions: AttemptQuestionSnapshot[];
  selectedAnswers: Record<string, string>;
  answerVersions?: Record<string, number>;
}

export interface AttemptQuestionReviewDTO extends AttemptQuestionSnapshot {
  selectedOptionId: string | null;
  correctOptionId: string;
  isCorrect: boolean;
  isUnanswered: boolean;
  explanation: string;
}

export interface AttemptResultDTO {
  id: string;
  testId: string;
  testSlug: string;
  testTitle: string;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  durationSeconds: number;
  timeTakenSeconds: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  marksPerQuestion: number;
  negativeMarking: number;
  totalMarks: number;
  score: number;
  percentage: number;
  attemptedCount: number;
  accuracy: number;
  review: AttemptQuestionReviewDTO[];
}
