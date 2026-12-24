import { NextRequest } from "next/server";
import { readJsonBody } from "@/lib/validation/body";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import {
  attachSessionCookie,
  enforceRateLimit,
  getOrIssueSessionId,
  verifySameOrigin,
} from "@/lib/security";
import { searchParamsToObject } from "@/lib/validation";
import { discussionService } from "./service";
import {
  createDiscussionBodySchema,
  discussionQuestionParamSchema,
  listDiscussionsQuerySchema,
} from "./validation";

export async function listDiscussionsController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "discussions:list");
    const parsedParams = discussionQuestionParamSchema.parse(params);
    const parsedQuery = listDiscussionsQuerySchema.parse(
      searchParamsToObject(request.nextUrl.searchParams)
    );
    const { items, meta } = await discussionService.listDiscussions(
      parsedParams.id,
      parsedQuery.page,
      parsedQuery.limit
    );
    return jsonSuccess(items, "Discussions fetched successfully", { meta, requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/questions/:id/discussions" });
  }
}

export async function createDiscussionController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "discussions:create", { maxRequests: 15, windowSeconds: 60 });
    const parsedParams = discussionQuestionParamSchema.parse(params);

    const rawBody = await readJsonBody(request);
    const parsedBody = createDiscussionBodySchema.parse(rawBody);
    const { sessionId, isNew } = getOrIssueSessionId(request);

    const created = await discussionService.createDiscussion({
      questionId: parsedParams.id,
      anonymousSessionId: sessionId,
      displayName: parsedBody.displayName,
      message: parsedBody.message,
      parentId: parsedBody.parentId ?? null,
    });

    const response = jsonSuccess(created, "Comment posted successfully", {
      status: 201,
      requestId,
    });
    if (isNew) {
      attachSessionCookie(response, sessionId);
    }
    return response;
  } catch (err) {
    return jsonError(err, requestId, { route: "POST /api/v1/questions/:id/discussions" });
  }
}
