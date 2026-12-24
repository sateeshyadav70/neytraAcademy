import { NextRequest } from "next/server";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import {
  attachSessionCookie,
  enforceRateLimit,
  getOrIssueSessionId,
  verifySameOrigin,
} from "@/lib/security";
import { searchParamsToObject } from "@/lib/validation";
import { testService } from "./service";
import { listTestsQuerySchema, testSlugParamSchema } from "./validation";

export async function listTestsController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "tests:list");
    const parsed = listTestsQuerySchema.parse(searchParamsToObject(request.nextUrl.searchParams));
    const { items, meta } = await testService.listTests({
      categorySlug: parsed.category,
      page: parsed.page,
      limit: parsed.limit,
    });
    return jsonSuccess(items, "Tests fetched successfully", { meta, requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/tests" });
  }
}

export async function getTestBySlugController(request: NextRequest, params: { slug: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "tests:detail");
    const parsed = testSlugParamSchema.parse(params);
    const test = await testService.getTestBySlug(parsed.slug);
    return jsonSuccess(test, "Test fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/tests/:slug" });
  }
}

export async function startTestController(request: NextRequest, params: { slug: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "tests:start", { maxRequests: 20, windowSeconds: 60 });
    const parsed = testSlugParamSchema.parse(params);
    const { sessionId, isNew } = getOrIssueSessionId(request);
    const attempt = await testService.startTestAttempt(parsed.slug, sessionId);

    const response = jsonSuccess(attempt, "Test attempt started successfully", {
      status: 201,
      requestId,
    });
    if (isNew) {
      attachSessionCookie(response, sessionId);
    }
    return response;
  } catch (err) {
    return jsonError(err, requestId, { route: "POST /api/v1/tests/:slug/start" });
  }
}
