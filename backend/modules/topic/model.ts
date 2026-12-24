import mongoose, { Schema, type Model } from "mongoose";
import type { TopicDocument, TopicFormula } from "./types";

const formulaSchema = new Schema<TopicFormula>(
  {
    label: { type: String, required: true, trim: true, maxlength: 120 },
    expression: { type: String, required: true, trim: true, maxlength: 300 },
    note: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false }
);

const topicSchema = new Schema<TopicDocument>(
  {
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 120,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    formulas: {
      type: [formulaSchema],
      default: [],
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "Read each question carefully, select one option, and verify your answer to review the full explanation.",
    },
    displayOrder: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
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
    collection: "topics",
  }
);

topicSchema.index({ categoryId: 1, slug: 1 }, { unique: true, name: "uniq_topic_category_slug" });
topicSchema.index(
  { categoryId: 1, isActive: 1, displayOrder: 1 },
  { name: "idx_topic_category_active_order" }
);
topicSchema.index({ name: "text", description: "text" }, { name: "txt_topic_search" });

export const TopicModel: Model<TopicDocument> =
  (mongoose.models.Topic as Model<TopicDocument> | undefined) ??
  mongoose.model<TopicDocument>("Topic", topicSchema);
