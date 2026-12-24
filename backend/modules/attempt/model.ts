import mongoose, { Schema, type Model } from "mongoose";
import { ATTEMPT_STATUSES, DIFFICULTY_LEVELS, QUESTION_TYPES } from "@/lib/constants";
import type { AttemptGradingSnapshot, AttemptQuestionSnapshot, TestAttemptDocument } from "./types";

const optionSchema = new Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
  },
  { _id: false },
);

const questionSnapshotSchema = new Schema<AttemptQuestionSnapshot>(
  {
    questionId: { type: String, required: true },
    order: { type: Number, required: true },
    questionText: { type: String, required: true },
    questionType: { type: String, enum: QUESTION_TYPES, required: true },
    options: { type: [optionSchema], required: true },
    difficulty: { type: String, enum: DIFFICULTY_LEVELS, required: true },
    codeSnippet: {
      type: {
        language: { type: String, required: true },
        code: { type: String, required: true },
      },
      _id: false,
      default: undefined,
    },
    tableData: {
      type: {
        caption: { type: String },
        headers: { type: [String], required: true },
        rows: { type: [[String]], required: true },
      },
      _id: false,
      default: undefined,
    },
  },
  { _id: false },
);

const gradingSnapshotSchema = new Schema<AttemptGradingSnapshot>(
  {
    questionId: { type: String, required: true },
    optionIds: { type: [String], required: true },
    correctOptionId: { type: String, required: true },
    explanation: { type: String, required: true },
  },
  { _id: false },
);

const testAttemptSchema = new Schema<TestAttemptDocument>(
  {
    anonymousSessionId: { type: String, required: true, trim: true, maxlength: 64 },
    testId: { type: Schema.Types.ObjectId, ref: "Test", required: true },
    testSlug: { type: String, required: true },
    testTitle: { type: String, required: true },
    marksPerQuestion: { type: Number, required: true },
    negativeMarking: { type: Number, required: true, default: 0 },
    totalMarks: { type: Number, required: true },
    durationSeconds: { type: Number, required: true },
    questionsSnapshot: { type: [questionSnapshotSchema], required: true },
    gradingSnapshot: { type: [gradingSnapshotSchema], required: true },
    answerVersions: { type: Schema.Types.Mixed, default: {} },
    selectedAnswers: { type: Schema.Types.Mixed, default: {} },
    startedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ATTEMPT_STATUSES,
      required: true,
      default: "in_progress",
    },
    correctCount: { type: Number, required: true, default: 0 },
    incorrectCount: { type: Number, required: true, default: 0 },
    unansweredCount: { type: Number, required: true, default: 0 },
    score: { type: Number, required: true, default: 0 },
    percentage: { type: Number, required: true, default: 0 },
    timeTakenSeconds: { type: Number, required: true, default: 0 },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "testattempts",
    minimize: false,
  },
);

testAttemptSchema.index(
  { anonymousSessionId: 1, createdAt: -1 },
  { name: "idx_attempt_session_created" },
);
testAttemptSchema.index({ status: 1, expiresAt: 1 }, { name: "idx_attempt_status_expires" });

export const TestAttemptModel: Model<TestAttemptDocument> =
  (mongoose.models.TestAttempt as Model<TestAttemptDocument> | undefined) ??
  mongoose.model<TestAttemptDocument>("TestAttempt", testAttemptSchema);
