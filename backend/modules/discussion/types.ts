import type { Types } from "mongoose";
import type { DiscussionStatus } from "@/lib/constants";

export interface DiscussionDocument {
  _id: Types.ObjectId;
  questionId: Types.ObjectId;
  anonymousSessionId: string;
  displayName: string;
  message: string;
  parentId: Types.ObjectId | null;
  status: DiscussionStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface DiscussionDTO {
  id: string;
  questionId: string;
  displayName: string;
  message: string;
  parentId: string | null;
  createdAt: string;
  replies?: DiscussionDTO[];
}
