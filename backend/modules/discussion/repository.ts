import mongoose from "mongoose";
import { DiscussionModel } from "./model";
import type { DiscussionDocument } from "./types";

export class DiscussionRepository {
  async findApprovedByQuestion(
    questionId: string,
    page: number,
    limit: number,
  ): Promise<{ docs: DiscussionDocument[]; total: number }> {
    const qObjId = new mongoose.Types.ObjectId(questionId);
    const filter = {
      questionId: qObjId,
      status: "approved" as const,
      parentId: null,
    };
    const skip = (page - 1) * limit;

    const [docs, total] = await Promise.all([
      DiscussionModel.find(filter)
        .select(
          "_id questionId displayName message parentId status createdAt updatedAt",
        )
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean<DiscussionDocument[]>()
        .exec(),
      DiscussionModel.countDocuments(filter).exec(),
    ]);

    if (!docs.length) return { docs, total };
    // Follow only the threads on the requested page, one query per reply level.
    let parents = docs.map((item) => item._id);
    const seen = new Set(parents.map(String));
    while (parents.length) {
      const replies = await DiscussionModel.find({
        questionId: qObjId,
        status: "approved",
        parentId: { $in: parents },
      })
        .select("_id questionId displayName message parentId createdAt")
        .sort({ createdAt: 1, _id: 1 })
        .lean<DiscussionDocument[]>()
        .exec();
      parents = [];
      for (const reply of replies) {
        if (seen.has(String(reply._id))) continue;
        seen.add(String(reply._id));
        parents.push(reply._id);
        docs.push(reply);
      }
    }
    return { docs, total };
  }

  async findByIdAndQuestion(
    id: string,
    questionId: string,
  ): Promise<DiscussionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return DiscussionModel.findOne({ _id: id, questionId, status: "approved" })
      .select("_id questionId parentId status")
      .lean<DiscussionDocument | null>()
      .exec();
  }

  async create(input: {
    questionId: string;
    anonymousSessionId: string;
    displayName: string;
    message: string;
    parentId?: string | null;
  }): Promise<DiscussionDocument> {
    const created = await DiscussionModel.create({
      questionId: new mongoose.Types.ObjectId(input.questionId),
      anonymousSessionId: input.anonymousSessionId,
      displayName: input.displayName,
      message: input.message,
      parentId: input.parentId
        ? new mongoose.Types.ObjectId(input.parentId)
        : null,
      status: "approved",
    });
    return created.toObject() as DiscussionDocument;
  }
}

export const discussionRepository = new DiscussionRepository();
