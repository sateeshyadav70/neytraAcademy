import mongoose from "mongoose";
import { TestModel } from "./model";
import type { TestDocument } from "./types";

export class TestRepository {
  async findPaginated(params: {
    categoryId?: mongoose.Types.ObjectId;
    page: number;
    limit: number;
  }): Promise<{ docs: TestDocument[]; total: number }> {
    const filter: Record<string, unknown> = { isActive: true };
    if (params.categoryId) {
      filter.categoryId = params.categoryId;
    }

    const skip = (params.page - 1) * params.limit;
    const [docs, total] = await Promise.all([
      TestModel.find(filter)
        .select(
          "_id title slug categoryId description selectionMode questionCount durationSeconds instructions totalMarks marksPerQuestion negativeMarking isActive createdAt updatedAt"
        )
        .sort({ createdAt: -1, title: 1 })
        .skip(skip)
        .limit(params.limit)
        .lean<TestDocument[]>()
        .exec(),
      TestModel.countDocuments(filter).exec(),
    ]);

    return { docs, total };
  }

  async findBySlug(slug: string): Promise<TestDocument | null> {
    return TestModel.findOne({ slug, isActive: true })
      .lean<TestDocument | null>()
      .exec();
  }
}

export const testRepository = new TestRepository();
