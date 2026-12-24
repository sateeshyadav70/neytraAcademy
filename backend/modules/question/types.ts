import type { Types } from "mongoose";
import type { DifficultyLevel, QuestionType } from "@/lib/constants";

export interface QuestionOption {
  id: string;
  text: string;
}

export interface QuestionCodeSnippet {
  language: string;
  code: string;
}

export interface QuestionTableData {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface QuestionDocument {
  _id: Types.ObjectId;
  topicId: Types.ObjectId;
  seedKey: string;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  correctOptionId: string;
  explanation: string;
  difficulty: DifficultyLevel;
  tags: string[];
  codeSnippet?: QuestionCodeSnippet;
  tableData?: QuestionTableData;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Public DTO — NEVER contains correctOptionId or explanation. */
export interface PublicQuestionDTO {
  id: string;
  topicId: string;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  difficulty: DifficultyLevel;
  tags: string[];
  codeSnippet?: QuestionCodeSnippet;
  tableData?: QuestionTableData;
}

export interface CheckAnswerResultDTO {
  questionId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  correctOptionId: string;
  explanation: string;
}

export interface QuestionExplanationDTO {
  questionId: string;
  correctOptionId: string;
  explanation: string;
}
