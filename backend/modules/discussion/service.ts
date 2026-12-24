import { CACHE_NAMESPACE, CACHE_TTL } from "@/lib/constants";
import { connectToDatabase } from "@/lib/database/mongoose";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { cacheService } from "@/lib/redis/cache";
import { buildPaginationMeta } from "@/lib/validation";
import { questionRepository } from "@/modules/question/repository";
import type { PaginationMeta } from "@/types/api";
import { buildDiscussionTree, mapDiscussionToDTO } from "./mapper";
import { discussionRepository } from "./repository";
import type { DiscussionDTO } from "./types";

export class DiscussionService {
  async listDiscussions(
    questionId: string,
    page: number,
    limit: number
  ): Promise<{ items: DiscussionDTO[]; meta: PaginationMeta }> {
    const ns = CACHE_NAMESPACE.discussionsFor(questionId);
    const { value } = await cacheService.getOrSet(
      ns,
      `discussions:${questionId}:${page}:${limit}`,
      CACHE_TTL.DISCUSSIONS,
      async () => {
        await connectToDatabase();
        const { docs, total } = await discussionRepository.findApprovedByQuestion(
          questionId,
          page,
          limit
        );
        const flat = docs.map(mapDiscussionToDTO);
        return {
          items: buildDiscussionTree(flat),
          meta: buildPaginationMeta(page, limit, total),
        };
      }
    );
    return value;
  }

  async createDiscussion(input: {
    questionId: string;
    anonymousSessionId: string;
    displayName: string;
    message: string;
    parentId?: string | null;
  }): Promise<DiscussionDTO> {
    await connectToDatabase();
    const question = await questionRepository.findPublicById(input.questionId);
    if (!question) {
      throw new NotFoundError("Question was not found");
    }

    if (input.parentId) {
      const parent = await discussionRepository.findByIdAndQuestion(
        input.parentId,
        input.questionId
      );
      if (!parent) {
        throw new BadRequestError("Parent discussion does not exist for this question");
      }
    }

    const doc = await discussionRepository.create(input);
    await cacheService.invalidateNamespace(CACHE_NAMESPACE.discussionsFor(input.questionId));
    return mapDiscussionToDTO(doc);
  }
}

export const discussionService = new DiscussionService();
