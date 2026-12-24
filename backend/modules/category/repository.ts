import { CategoryModel } from "./model";
import type { CategoryDocument } from "./types";

export class CategoryRepository {
  async findAllActive(): Promise<CategoryDocument[]> {
    return CategoryModel.find({ isActive: true })
      .select("_id name slug description icon displayOrder isActive createdAt updatedAt")
      .sort({ displayOrder: 1, name: 1 })
      .lean<CategoryDocument[]>()
      .exec();
  }

  async findBySlug(slug: string): Promise<CategoryDocument | null> {
    return CategoryModel.findOne({ slug, isActive: true })
      .select("_id name slug description icon displayOrder isActive createdAt updatedAt")
      .lean<CategoryDocument | null>()
      .exec();
  }

  async findByIds(ids: string[]): Promise<CategoryDocument[]> {
    if (ids.length === 0) return [];
    return CategoryModel.find({ _id: { $in: ids }, isActive: true })
      .select("_id name slug description icon displayOrder isActive createdAt updatedAt")
      .lean<CategoryDocument[]>()
      .exec();
  }
}

export const categoryRepository = new CategoryRepository();
