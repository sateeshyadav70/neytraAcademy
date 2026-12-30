import type { Types } from "mongoose";

export const CODING_LANGUAGES = [
  "python",
  "c",
  "cpp",
  "java",
  "javascript",
  "typescript",
  "csharp",
  "go",
  "rust",
  "php",
  "ruby",
] as const;
export type CodingLanguage = (typeof CODING_LANGUAGES)[number];
export type CodingDifficulty = "easy" | "medium" | "hard";
export type AssessmentStatus = "draft" | "published" | "archived";
export type AttemptStatus = "in_progress" | "submitted" | "timed_out";
export type SubmissionStatus =
  | "accepted"
  | "wrong_answer"
  | "compile_error"
  | "runtime_error"
  | "time_limit"
  | "system_error";
export type ProctorSeverity = "info" | "warning" | "high";

export interface AssessmentDocument {
  _id: Types.ObjectId;
  title: string;
  description: string;
  durationSeconds: number;
  supportedLanguages: CodingLanguage[];
  status: AssessmentStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CodingQuestionDocument {
  _id: Types.ObjectId;
  assessmentId: Types.ObjectId;
  title: string;
  statement: string;
  difficulty: CodingDifficulty;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  marks: number;
  order: number;
  starterCode: Partial<Record<CodingLanguage, string>>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TestCaseDocument {
  _id: Types.ObjectId;
  assessmentId: Types.ObjectId;
  questionId: Types.ObjectId;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AssessmentAttemptDocument {
  _id: Types.ObjectId;
  assessmentId: Types.ObjectId;
  studentSessionId: string;
  status: AttemptStatus;
  startedAt: Date;
  expiresAt: Date;
  submittedAt?: Date;
  score: number;
  maxScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CodeSubmissionDocument {
  _id: Types.ObjectId;
  assessmentId: Types.ObjectId;
  attemptId: Types.ObjectId;
  questionId: Types.ObjectId;
  studentSessionId: string;
  language: CodingLanguage;
  sourceCode: string;
  status: SubmissionStatus;
  passedTestCases: number;
  totalTestCases: number;
  awardedMarks: number;
  executionTimeMs?: number;
  memoryKb?: number;
  publicOutput?: string;
  compileOutput?: string;
  createdAt: Date;
}

export interface ProctoringEventDocument {
  _id: Types.ObjectId;
  assessmentId: Types.ObjectId;
  attemptId: Types.ObjectId;
  studentSessionId: string;
  eventType: string;
  severity: ProctorSeverity;
  details: Record<string, string | number | boolean>;
  occurredAt: Date;
  createdAt: Date;
}

export interface PublicQuestion {
  id: string;
  title: string;
  statement: string;
  difficulty: CodingDifficulty;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  marks: number;
  order: number;
  starterCode: Partial<Record<CodingLanguage, string>>;
}

export interface AssessmentSummary {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
  supportedLanguages: CodingLanguage[];
  questionCount: number;
  maxScore: number;
  status?: AssessmentStatus;
  createdAt: string;
  updatedAt: string;
}
