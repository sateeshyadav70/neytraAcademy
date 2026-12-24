import type { Types } from "mongoose";

export interface CategoryDocument {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  displayOrder: number;
  topicCount?: number;
}

export interface CategoryDetailDTO extends CategoryDTO {
  topics: Array<{
    id: string;
    name: string;
    slug: string;
    description: string;
    displayOrder: number;
    questionCount?: number;
  }>;
}
