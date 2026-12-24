import { NextRequest } from "next/server";
import { readJsonBody } from "@/lib/validation/body";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { enforceRateLimit, getSessionIdFromRequest, verifySameOrigin } from "@/lib/security";
import { attemptService } from "./service";
import { attemptIdParamSchema, updateAnswerBodySchema } from "./validation";

export async function getAttemptController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "attempts:get");
    const parsed = attemptIdParamSchema.parse(params);
    const sessionId = getSessionIdFromRequest(request);
    const attempt = await attemptService.getAttempt(parsed.id, sessionId);
    return jsonSuccess(attempt, "Attempt fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/attempts/:id" });
  }
}

export async function updateAttemptAnswerController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "attempts:answer", { maxRequests: 120, windowSeconds: 60 });
    const parsedParams = attemptIdParamSchema.parse(params);
    const sessionId = getSessionIdFromRequest(request);

    const rawBody = await readJsonBody(request);
    const parsedBody = updateAnswerBodySchema.parse(rawBody);
    const updated = await attemptService.saveAnswer({
      attemptId: parsedParams.id,
      sessionId,
      questionId: parsedBody.questionId,
      version: parsedBody.version,
      selectedOptionId: parsedBody.selectedOptionId,
    });
    return jsonSuccess(updated, "Answer saved successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "PATCH /api/v1/attempts/:id/answers" });
  }
}

export async function submitAttemptController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "attempts:submit", { maxRequests: 30, windowSeconds: 60 });
    const parsed = attemptIdParamSchema.parse(params);
    const sessionId = getSessionIdFromRequest(request);
    const result = await attemptService.submitAttempt(parsed.id, sessionId);
    return jsonSuccess(result, "Attempt submitted successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "POST /api/v1/attempts/:id/submit" });
  }
}

export async function getAttemptResultController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "attempts:result");
    const parsed = attemptIdParamSchema.parse(params);
    const sessionId = getSessionIdFromRequest(request);
    const result = await attemptService.getAttemptResult(parsed.id, sessionId);
    return jsonSuccess(result, "Attempt result fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/attempts/:id/result" });
  }
}
