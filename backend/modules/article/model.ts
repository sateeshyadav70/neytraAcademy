import mongoose, { Schema, type Model } from "mongoose";
import { ARTICLE_TYPES } from "@/lib/constants";
import type { ArticleDocument } from "./types";

const articleSchema = new Schema<ArticleDocument>(
  {
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 220 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 160,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    type: { type: String, enum: ARTICLE_TYPES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 600 },
    content: { type: String, required: true, minlength: 20, maxlength: 25000 },
    tags: { type: [String], default: [] },
    publishedAt: { type: Date, required: true, default: Date.now },
    sourceUrl: { type: String, trim: true, maxlength: 500, default: undefined },
    isFictionalSample: { type: Boolean, required: true, default: false },
    isPublished: { type: Boolean, required: true, default: true },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "articles",
  }
);

articleSchema.index({ slug: 1 }, { unique: true, name: "uniq_article_slug" });
articleSchema.index(
  { type: 1, isPublished: 1, publishedAt: -1 },
  { name: "idx_article_type_published_date" }
);
articleSchema.index(
  { title: "text", description: "text", tags: "text" },
  { name: "txt_article_search" }
);

export const ArticleModel: Model<ArticleDocument> =
  (mongoose.models.Article as Model<ArticleDocument> | undefined) ??
  mongoose.model<ArticleDocument>("Article", articleSchema);
