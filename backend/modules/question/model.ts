import mongoose, { Schema, type Model } from "mongoose";
import { DIFFICULTY_LEVELS, QUESTION_TYPES } from "@/lib/constants";
import type {
  QuestionCodeSnippet,
  QuestionDocument,
  QuestionOption,
  QuestionTableData,
} from "./types";

const optionSchema = new Schema<QuestionOption>(
  {
    id: { type: String, required: true, trim: true, maxlength: 32 },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

const codeSnippetSchema = new Schema<QuestionCodeSnippet>(
  {
    language: { type: String, required: true, trim: true, maxlength: 40 },
    code: { type: String, required: true, maxlength: 8000 },
  },
  { _id: false }
);

const tableDataSchema = new Schema<QuestionTableData>(
  {
    caption: { type: String, trim: true, maxlength: 240 },
    headers: { type: [String], required: true },
    rows: { type: [[String]], required: true },
  },
  { _id: false }
);

const questionSchema = new Schema<QuestionDocument>(
  {
    topicId: {
      type: Schema.Types.ObjectId,
      ref: "Topic",
      required: true,
    },
    seedKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 3000,
    },
    questionType: {
      type: String,
      enum: QUESTION_TYPES,
      required: true,
      default: "single_choice",
    },
    options: {
      type: [optionSchema],
      required: true,
      validate: {
        validator(options: QuestionOption[]) {
          if (!Array.isArray(options) || options.length < 2 || options.length > 6) {
            return false;
          }
          const ids = new Set(options.map((o) => o.id));
          return ids.size === options.length;
        },
        message: "Options must contain 2 to 6 items with unique identifiers",
      },
    },
    correctOptionId: {
      type: String,
      required: true,
      trim: true,
    },
    explanation: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 4000,
    },
    difficulty: {
      type: String,
      enum: DIFFICULTY_LEVELS,
      required: true,
      default: "medium",
    },
    tags: {
      type: [String],
      default: [],
    },
    codeSnippet: {
      type: codeSnippetSchema,
      default: undefined,
    },
    tableData: {
      type: tableDataSchema,
      default: undefined,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "questions",
  }
);

questionSchema.pre("validate", function () {
  const matches = this.options.filter((opt) => opt.id === this.correctOptionId);
  if (matches.length !== 1) {
    this.invalidate(
      "correctOptionId",
      "correctOptionId must reference exactly one valid option in options"
    );
  }
});

questionSchema.index({ seedKey: 1 }, { unique: true, name: "uniq_question_seed_key" });
questionSchema.index(
  { topicId: 1, isActive: 1, _id: 1 },
  { name: "idx_question_topic_active_id" }
);
questionSchema.index(
  { topicId: 1, isActive: 1, difficulty: 1, _id: 1 },
  { name: "idx_question_topic_active_diff_id" }
);
questionSchema.index({ questionText: "text", tags: "text" }, { name: "txt_question_search" });

export const QuestionModel: Model<QuestionDocument> =
  (mongoose.models.Question as Model<QuestionDocument> | undefined) ??
  mongoose.model<QuestionDocument>("Question", questionSchema);
