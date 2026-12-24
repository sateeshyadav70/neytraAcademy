import mongoose, { Schema, type Model } from "mongoose";
import { DIFFICULTY_LEVELS } from "@/lib/constants";
import type { TestDocument, TestSelectionRules } from "./types";

const selectionRulesSchema = new Schema<TestSelectionRules>(
  {
    questionCount: { type: Number, required: true, min: 1, max: 100 },
    topicIds: { type: [Schema.Types.ObjectId], ref: "Topic", default: undefined },
    difficulty: { type: String, enum: DIFFICULTY_LEVELS, default: undefined },
  },
  { _id: false }
);

const testSchema = new Schema<TestDocument>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 180 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 140,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    description: { type: String, required: true, trim: true, maxlength: 800 },
    selectionMode: {
      type: String,
      enum: ["fixed", "random"],
      required: true,
      default: "fixed",
    },
    questionIds: { type: [Schema.Types.ObjectId], ref: "Question", default: [] },
    selectionRules: { type: selectionRulesSchema, default: undefined },
    durationSeconds: { type: Number, required: true, min: 60, max: 14400 },
    instructions: {
      type: [String],
      default: [
        "The timer is controlled by the server and begins as soon as you start.",
        "Your answers are saved automatically as you navigate.",
        "You can update or clear any answer before time expires.",
        "The test is automatically submitted when the timer reaches zero.",
      ],
    },
    questionCount: { type: Number, required: true, min: 1, max: 100 },
    totalMarks: { type: Number, required: true, min: 1 },
    marksPerQuestion: { type: Number, required: true, min: 0.25, default: 1 },
    negativeMarking: { type: Number, required: true, min: 0, default: 0 },
    isActive: { type: Boolean, required: true, default: true },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "tests",
  }
);

testSchema.index({ slug: 1 }, { unique: true, name: "uniq_test_slug" });
testSchema.index(
  { categoryId: 1, isActive: 1, createdAt: -1 },
  { name: "idx_test_category_active_created" }
);
testSchema.index({ title: "text", description: "text" }, { name: "txt_test_search" });

export const TestModel: Model<TestDocument> =
  (mongoose.models.Test as Model<TestDocument> | undefined) ??
  mongoose.model<TestDocument>("Test", testSchema);
