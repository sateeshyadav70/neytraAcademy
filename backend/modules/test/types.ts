import type { Types } from "mongoose";
import type { DifficultyLevel } from "@/lib/constants";

export type TestSelectionMode = "fixed" | "random";

export interface TestSelectionRules {
  questionCount: number;
  topicIds?: Types.ObjectId[];
  difficulty?: DifficultyLevel;
}

export interface TestDocument {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  categoryId: Types.ObjectId;
  description: string;
  selectionMode: TestSelectionMode;
  questionIds: Types.ObjectId[];
  selectionRules?: TestSelectionRules;
  durationSeconds: number;
  instructions: string[];
  totalMarks: number;
  marksPerQuestion: number;
  negativeMarking: number;
  questionCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TestDTO {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categorySlug?: string;
  categoryName?: string;
  description: string;
  selectionMode: TestSelectionMode;
  questionCount: number;
  durationSeconds: number;
  instructions: string[];
  totalMarks: number;
  marksPerQuestion: number;
  negativeMarking: number;
}
