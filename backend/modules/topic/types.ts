import type { Types } from "mongoose";

export interface TopicFormula {
  label: string;
  expression: string;
  note?: string;
}

export interface TopicDocument {
  _id: Types.ObjectId;
  categoryId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  formulas: TopicFormula[];
  instructions: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TopicDTO {
  id: string;
  categoryId: string;
  categorySlug?: string;
  categoryName?: string;
  name: string;
  slug: string;
  description: string;
  formulas: TopicFormula[];
  instructions: string;
  displayOrder: number;
  questionCount?: number;
}
