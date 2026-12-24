import mongoose from "mongoose";
import type { DifficultyLevel } from "@/lib/constants";
import { QuestionModel } from "./model";
import type { QuestionDocument } from "./types";

export const PUBLIC_QUESTION_PROJECTION =
  "_id topicId questionText questionType options difficulty tags codeSnippet tableData";

export const GRADING_QUESTION_PROJECTION =
  "_id topicId options correctOptionId explanation isActive";

export class QuestionRepository {
  async countBefore(topicId: string, id: string) {
    return QuestionModel.countDocuments({
      topicId,
      isActive: true,
      _id: { $lt: new mongoose.Types.ObjectId(id) },
    }).exec();
  }
  async findPaginatedPublic(params: {
    topicId: string;
    page: number;
    limit: number;
    difficulty?: DifficultyLevel;
  }): Promise<{ docs: QuestionDocument[]; total: number }> {
    const filter: Record<string, unknown> = {
      topicId: new mongoose.Types.ObjectId(params.topicId),
      isActive: true,
    };
    if (params.difficulty) {
      filter.difficulty = params.difficulty;
    }

    const skip = (params.page - 1) * params.limit;

    const [docs, total] = await Promise.all([
      QuestionModel.find(filter)
        .select(PUBLIC_QUESTION_PROJECTION)
        .sort({ _id: 1 })
        .skip(skip)
        .limit(params.limit)
        .lean<QuestionDocument[]>()
        .exec(),
      QuestionModel.countDocuments(filter).exec(),
    ]);

    return { docs, total };
  }

  async findPublicById(id: string): Promise<QuestionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return QuestionModel.findOne({ _id: id, isActive: true })
      .select(PUBLIC_QUESTION_PROJECTION)
      .lean<QuestionDocument | null>()
      .exec();
  }

  async findForGradingById(id: string): Promise<QuestionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return QuestionModel.findOne({ _id: id, isActive: true })
      .select(GRADING_QUESTION_PROJECTION)
      .lean<QuestionDocument | null>()
      .exec();
  }

  async findActiveByIds(ids: mongoose.Types.ObjectId[]): Promise<QuestionDocument[]> {
    if (ids.length === 0) return [];
    return QuestionModel.find({ _id: { $in: ids }, isActive: true })
      .select(
        "_id topicId questionText questionType options correctOptionId explanation difficulty tags codeSnippet tableData",
      )
      .lean<QuestionDocument[]>()
      .exec();
  }
}

export const questionRepository = new QuestionRepository();
