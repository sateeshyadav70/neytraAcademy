import mongoose from "mongoose";
import { TopicModel } from "./model";
import type { TopicDocument } from "./types";

export class TopicRepository {
  async findActive(categoryId?: mongoose.Types.ObjectId): Promise<TopicDocument[]> {
    const filter: Record<string, unknown> = { isActive: true };
    if (categoryId) {
      filter.categoryId = categoryId;
    }
    return TopicModel.find(filter)
      .select("_id categoryId name slug description formulas instructions displayOrder isActive createdAt updatedAt")
      .sort({ displayOrder: 1, name: 1 })
      .lean<TopicDocument[]>()
      .exec();
  }

  async findById(id: string): Promise<TopicDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return TopicModel.findOne({ _id: id, isActive: true })
      .select("_id categoryId name slug description formulas instructions displayOrder isActive createdAt updatedAt")
      .lean<TopicDocument | null>()
      .exec();
  }
}

export const topicRepository = new TopicRepository();
