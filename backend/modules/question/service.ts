import { PAGINATION, CACHE_NAMESPACE, CACHE_TTL, type DifficultyLevel } from "@/lib/constants";
import { connectToDatabase } from "@/lib/database/mongoose";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { cacheService } from "@/lib/redis/cache";
import { buildPaginationMeta } from "@/lib/validation";
import type { PaginationMeta } from "@/types/api";
import { mapQuestionToPublicDTO } from "./mapper";
import { questionRepository } from "./repository";
import type { CheckAnswerResultDTO, PublicQuestionDTO, QuestionExplanationDTO } from "./types";

export class QuestionService {
  async pageForQuestion(topicId: string, id: string) {
    const question = await this.getPublicQuestionById(id);
    if (question.topicId !== topicId) throw new NotFoundError("Question was not found");
    await connectToDatabase();
    return (
      1 +
      Math.floor(
        (await questionRepository.countBefore(topicId, id)) / PAGINATION.DEFAULT_QUESTIONS_LIMIT,
      )
    );
  }
  async listQuestions(params: {
    topicId: string;
    page: number;
    limit: number;
    difficulty?: DifficultyLevel;
  }): Promise<{ items: PublicQuestionDTO[]; meta: PaginationMeta }> {
    const suffix = `questions:${params.topicId}:${params.difficulty ?? "all"}:${params.page}:${params.limit}`;
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.QUESTIONS,
      suffix,
      CACHE_TTL.QUESTIONS,
      async () => {
        await connectToDatabase();
        const { docs, total } = await questionRepository.findPaginatedPublic(params);
        return {
          items: docs.map(mapQuestionToPublicDTO),
          meta: buildPaginationMeta(params.page, params.limit, total),
        };
      },
    );
    return value;
  }

  async getPublicQuestionById(id: string): Promise<PublicQuestionDTO> {
    const { value } = await cacheService.getOrSet(
      CACHE_NAMESPACE.QUESTIONS,
      `question:${id}`,
      CACHE_TTL.QUESTIONS,
      async () => {
        await connectToDatabase();
        const doc = await questionRepository.findPublicById(id);
        if (!doc) {
          throw new NotFoundError("Question was not found");
        }
        return mapQuestionToPublicDTO(doc);
      },
    );
    return value;
  }

  async checkAnswer(id: string, selectedOptionId: string): Promise<CheckAnswerResultDTO> {
    await connectToDatabase();
    const doc = await questionRepository.findForGradingById(id);
    if (!doc) {
      throw new NotFoundError("Question was not found");
    }

    const isValidOption = doc.options.some((opt) => opt.id === selectedOptionId);
    if (!isValidOption) {
      throw new BadRequestError(`Option '${selectedOptionId}' does not belong to this question`);
    }

    return {
      questionId: doc._id.toString(),
      selectedOptionId,
      isCorrect: selectedOptionId === doc.correctOptionId,
      correctOptionId: doc.correctOptionId,
      explanation: doc.explanation,
    };
  }

  async getExplanation(id: string): Promise<QuestionExplanationDTO> {
    await connectToDatabase();
    const doc = await questionRepository.findForGradingById(id);
    if (!doc) {
      throw new NotFoundError("Question was not found");
    }

    return {
      questionId: doc._id.toString(),
      correctOptionId: doc.correctOptionId,
      explanation: doc.explanation,
    };
  }
}

export const questionService = new QuestionService();
