import { NextRequest } from "next/server";
import { readJsonBody } from "@/lib/validation/body";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { enforceRateLimit, verifySameOrigin } from "@/lib/security";
import { searchParamsToObject } from "@/lib/validation";
import { questionService } from "./service";
import {
  checkAnswerBodySchema,
  listQuestionsQuerySchema,
  questionIdParamSchema,
} from "./validation";

export async function listQuestionsController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "questions:list");
    const parsed = listQuestionsQuerySchema.parse(
      searchParamsToObject(request.nextUrl.searchParams)
    );
    const { items, meta } = await questionService.listQuestions(parsed);
    return jsonSuccess(items, "Questions fetched successfully", { meta, requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/questions" });
  }
}

export async function getQuestionByIdController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "questions:detail");
    const parsed = questionIdParamSchema.parse(params);
    const question = await questionService.getPublicQuestionById(parsed.id);
    return jsonSuccess(question, "Question fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/questions/:id" });
  }
}

export async function checkAnswerController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "questions:check", { maxRequests: 60, windowSeconds: 60 });
    const parsedParams = questionIdParamSchema.parse(params);
    const rawBody = await readJsonBody(request);
    const parsedBody = checkAnswerBodySchema.parse(rawBody);
    const result = await questionService.checkAnswer(parsedParams.id, parsedBody.selectedOptionId);
    return jsonSuccess(result, result.isCorrect ? "Correct answer" : "Incorrect answer", {
      requestId,
    });
  } catch (err) {
    return jsonError(err, requestId, { route: "POST /api/v1/questions/:id/check" });
  }
}

export async function getQuestionExplanationController(
  request: NextRequest,
  params: { id: string }
) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "questions:explanation", { maxRequests: 60, windowSeconds: 60 });
    const parsed = questionIdParamSchema.parse(params);
    const explanation = await questionService.getExplanation(parsed.id);
    return jsonSuccess(explanation, "Explanation fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/questions/:id/explanation" });
  }
}
