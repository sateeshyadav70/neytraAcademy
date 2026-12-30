import mongoose, { Schema, type Model } from "mongoose";
import {
  CODING_LANGUAGES,
  type AssessmentAttemptDocument,
  type AssessmentDocument,
  type CodingQuestionDocument,
  type CodeSubmissionDocument,
  type ProctoringEventDocument,
  type TestCaseDocument,
} from "./types";

const assessmentSchema = new Schema<AssessmentDocument>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    durationSeconds: { type: Number, required: true, min: 60, max: 21600 },
    supportedLanguages: [{ type: String, enum: CODING_LANGUAGES, required: true }],
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft" },
    createdBy: { type: String, required: true, maxlength: 120 },
  },
  { timestamps: true, versionKey: false, collection: "codingassessments" },
);
assessmentSchema.index({ status: 1, createdAt: -1 }, { name: "idx_coding_assessment_status" });

const questionSchema = new Schema<CodingQuestionDocument>(
  {
    assessmentId: { type: Schema.Types.ObjectId, ref: "CodingAssessment", required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 180 },
    statement: { type: String, required: true, trim: true, maxlength: 20000 },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], required: true },
    inputFormat: { type: String, required: true, maxlength: 5000 },
    outputFormat: { type: String, required: true, maxlength: 5000 },
    constraints: { type: String, required: true, maxlength: 5000 },
    sampleInput: { type: String, required: true, maxlength: 5000 },
    sampleOutput: { type: String, required: true, maxlength: 5000 },
    marks: { type: Number, required: true, min: 1, max: 1000 },
    order: { type: Number, required: true, min: 0, default: 0 },
    starterCode: { type: Schema.Types.Mixed, default: {} },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false, collection: "codingquestions" },
);
questionSchema.index({ assessmentId: 1, isActive: 1, order: 1 }, { name: "idx_coding_question_order" });

const testCaseSchema = new Schema<TestCaseDocument>(
  {
    assessmentId: { type: Schema.Types.ObjectId, ref: "CodingAssessment", required: true },
    questionId: { type: Schema.Types.ObjectId, ref: "CodingQuestion", required: true },
    input: { type: String, required: true, maxlength: 20000 },
    expectedOutput: { type: String, required: true, maxlength: 20000 },
    isHidden: { type: Boolean, default: true },
    order: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true, versionKey: false, collection: "codingtestcases" },
);
testCaseSchema.index({ questionId: 1, order: 1 }, { name: "idx_coding_testcase_order" });

const attemptSchema = new Schema<AssessmentAttemptDocument>(
  {
    assessmentId: { type: Schema.Types.ObjectId, ref: "CodingAssessment", required: true },
    studentSessionId: { type: String, required: true, maxlength: 64 },
    status: { type: String, enum: ["in_progress", "submitted", "timed_out"], default: "in_progress" },
    startedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date },
    score: { type: Number, default: 0, min: 0 },
    maxScore: { type: Number, required: true, min: 0 },
  },
  { timestamps: true, versionKey: false, collection: "codingassessmentattempts" },
);
attemptSchema.index(
  { assessmentId: 1, studentSessionId: 1 },
  { unique: true, name: "uq_coding_assessment_student_attempt" },
);
attemptSchema.index({ status: 1, expiresAt: 1 }, { name: "idx_coding_attempt_live" });

const submissionSchema = new Schema<CodeSubmissionDocument>(
  {
    assessmentId: { type: Schema.Types.ObjectId, ref: "CodingAssessment", required: true },
    attemptId: { type: Schema.Types.ObjectId, ref: "CodingAssessmentAttempt", required: true },
    questionId: { type: Schema.Types.ObjectId, ref: "CodingQuestion", required: true },
    studentSessionId: { type: String, required: true, maxlength: 64 },
    language: { type: String, enum: CODING_LANGUAGES, required: true },
    sourceCode: { type: String, required: true, maxlength: 30000 },
    status: {
      type: String,
      enum: ["accepted", "wrong_answer", "compile_error", "runtime_error", "time_limit", "system_error"],
      required: true,
    },
    passedTestCases: { type: Number, required: true, min: 0 },
    totalTestCases: { type: Number, required: true, min: 0 },
    awardedMarks: { type: Number, required: true, min: 0 },
    executionTimeMs: { type: Number, min: 0 },
    memoryKb: { type: Number, min: 0 },
    publicOutput: { type: String, maxlength: 64000 },
    compileOutput: { type: String, maxlength: 64000 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false, collection: "codingsubmissions" },
);
submissionSchema.index({ attemptId: 1, createdAt: -1 }, { name: "idx_coding_submission_history" });
submissionSchema.index({ attemptId: 1, questionId: 1, createdAt: -1 }, { name: "idx_coding_submission_latest" });

const eventSchema = new Schema<ProctoringEventDocument>(
  {
    assessmentId: { type: Schema.Types.ObjectId, ref: "CodingAssessment", required: true },
    attemptId: { type: Schema.Types.ObjectId, ref: "CodingAssessmentAttempt", required: true },
    studentSessionId: { type: String, required: true, maxlength: 64 },
    eventType: { type: String, required: true, maxlength: 64 },
    severity: { type: String, enum: ["info", "warning", "high"], required: true },
    details: { type: Schema.Types.Mixed, default: {} },
    occurredAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false, collection: "codingproctoringevents" },
);
eventSchema.index({ attemptId: 1, occurredAt: -1 }, { name: "idx_coding_event_attempt_time" });
eventSchema.index({ assessmentId: 1, occurredAt: -1 }, { name: "idx_coding_event_assessment_time" });

export const CodingAssessmentModel: Model<AssessmentDocument> =
  (mongoose.models.CodingAssessment as Model<AssessmentDocument> | undefined) ??
  mongoose.model<AssessmentDocument>("CodingAssessment", assessmentSchema);
export const CodingQuestionModel: Model<CodingQuestionDocument> =
  (mongoose.models.CodingQuestion as Model<CodingQuestionDocument> | undefined) ??
  mongoose.model<CodingQuestionDocument>("CodingQuestion", questionSchema);
export const CodingTestCaseModel: Model<TestCaseDocument> =
  (mongoose.models.CodingTestCase as Model<TestCaseDocument> | undefined) ??
  mongoose.model<TestCaseDocument>("CodingTestCase", testCaseSchema);
export const CodingAssessmentAttemptModel: Model<AssessmentAttemptDocument> =
  (mongoose.models.CodingAssessmentAttempt as Model<AssessmentAttemptDocument> | undefined) ??
  mongoose.model<AssessmentAttemptDocument>("CodingAssessmentAttempt", attemptSchema);
export const CodeSubmissionModel: Model<CodeSubmissionDocument> =
  (mongoose.models.CodeSubmission as Model<CodeSubmissionDocument> | undefined) ??
  mongoose.model<CodeSubmissionDocument>("CodeSubmission", submissionSchema);
export const ProctoringEventModel: Model<ProctoringEventDocument> =
  (mongoose.models.CodingProctoringEvent as Model<ProctoringEventDocument> | undefined) ??
  mongoose.model<ProctoringEventDocument>("CodingProctoringEvent", eventSchema);
