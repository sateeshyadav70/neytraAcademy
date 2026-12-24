import mongoose, { Schema, type Model } from "mongoose";
import { DISCUSSION_STATUSES } from "@/lib/constants";
import type { DiscussionDocument } from "./types";

const discussionSchema = new Schema<DiscussionDocument>(
  {
    questionId: {
      type: Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    anonymousSessionId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1500,
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: "Discussion",
      default: null,
    },
    status: {
      type: String,
      enum: DISCUSSION_STATUSES,
      required: true,
      default: "approved",
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "discussions",
  },
);

discussionSchema.index(
  { questionId: 1, status: 1, createdAt: -1 },
  { name: "idx_discussion_question_status_created" },
);

discussionSchema.index(
  { questionId: 1, anonymousSessionId: 1 },
  {
    name: "uniq_seed_discussion",
    unique: true,
    // User session IDs are hex, seed markers begin with "seed:".
    partialFilterExpression: {
      anonymousSessionId: { $gte: "seed:", $lt: "seed;" },
    },
  },
);
discussionSchema.index(
  { questionId: 1, status: 1, parentId: 1, createdAt: -1, _id: -1 },
  { name: "idx_discussion_threads" },
);

export const DiscussionModel: Model<DiscussionDocument> =
  (mongoose.models.Discussion as Model<DiscussionDocument> | undefined) ??
  mongoose.model<DiscussionDocument>("Discussion", discussionSchema);
