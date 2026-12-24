import type { Types } from "mongoose";
import type { ArticleType } from "@/lib/constants";

export interface ArticleDocument {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  type: ArticleType;
  description: string;
  content: string;
  tags: string[];
  publishedAt: Date;
  sourceUrl?: string;
  isFictionalSample: boolean;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ArticleSummaryDTO {
  id: string;
  title: string;
  slug: string;
  type: ArticleType;
  description: string;
  tags: string[];
  publishedAt: string;
  isFictionalSample: boolean;
}

export interface ArticleDetailDTO extends ArticleSummaryDTO {
  content: string;
  sourceUrl?: string;
}
