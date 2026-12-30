import { NextResponse, type NextRequest } from "next/server";
import { enforceRateLimit, getOrIssueSessionId, attachSessionCookie, verifySameOrigin } from "@/lib/security";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { ValidationError } from "@/lib/errors";
import { readJsonBody } from "@/lib/validation/body";
import { requireAdmin, requireStudentSession } from "./auth";
import { codingAssessmentService } from "./service";
import {
  assessmentIdParams,
  createAssessmentBody,
  createQuestionBody,
  listQuery,
  proctorEventBody,
  questionIdParams,
  runCodeBody,
  submitCodeBody,
  updateAssessmentBody,
  updateQuestionBody,
} from "./validation";

function query(request: NextRequest) {
  return Object.fromEntries(request.nextUrl.searchParams.entries());
}

async function adminLimit(request: NextRequest, bucket: string) {
  requireAdmin(request);
  await enforceRateLimit(request, `coding:${bucket}`, { maxRequests: 180, windowSeconds: 60 });
}

export async function listAssessmentsController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    const hasAdminHeader = request.headers.has("authorization");
    const admin = hasAdminHeader;
    if (admin) await adminLimit(request, "assessment:list-admin");
    else await enforceRateLimit(request, "coding:assessment:list");
    const parsed = listQuery.parse(query(request));
    const result = await codingAssessmentService.list({ ...parsed, admin });
    return jsonSuccess(result.items, "Coding assessments fetched", { meta: result.meta, requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "GET /api/v1/coding-assessments" });
  }
}

export async function createAssessmentController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await adminLimit(request, "assessment:create");
    const body = createAssessmentBody.parse(await readJsonBody(request, 64 * 1024));
    const item = await codingAssessmentService.create(body, "deployment-instructor");
    return jsonSuccess(item, "Coding assessment created", { status: 201, requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/coding-assessments" });
  }
}

export async function assessmentController(
  request: NextRequest,
  params: Promise<{ id: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "coding:assessment:detail");
    const parsed = assessmentIdParams.parse(await params);
    const admin = request.headers.has("authorization");
    if (admin) requireAdmin(request);
    return jsonSuccess(
      await codingAssessmentService.get(parsed.id, admin),
      "Coding assessment fetched",
      { requestId },
    );
  } catch (error) {
    return jsonError(error, requestId, { route: "GET /api/v1/coding-assessments/:id" });
  }
}

export async function updateAssessmentController(
  request: NextRequest,
  params: Promise<{ id: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await adminLimit(request, "assessment:update");
    const { id } = assessmentIdParams.parse(await params);
    const body = updateAssessmentBody.parse(await readJsonBody(request, 64 * 1024));
    return jsonSuccess(await codingAssessmentService.update(id, body), "Coding assessment updated", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "PUT /api/v1/coding-assessments/:id" });
  }
}

export async function archiveAssessmentController(
  request: NextRequest,
  params: Promise<{ id: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await adminLimit(request, "assessment:delete");
    const { id } = assessmentIdParams.parse(await params);
    return jsonSuccess(await codingAssessmentService.archive(id), "Coding assessment archived", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "DELETE /api/v1/coding-assessments/:id" });
  }
}

export async function publishAssessmentController(
  request: NextRequest,
  params: Promise<{ id: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await adminLimit(request, "assessment:publish");
    const { id } = assessmentIdParams.parse(await params);
    const body = await readJsonBody(request, 16 * 1024);
    if (typeof body !== "object" || body === null || typeof (body as { published?: unknown }).published !== "boolean") {
      throw new ValidationError("published must be a boolean");
    }
    return jsonSuccess(
      await codingAssessmentService.setStatus(id, (body as { published: boolean }).published ? "published" : "draft"),
      "Coding assessment status updated",
      { requestId },
    );
  } catch (error) {
    return jsonError(error, requestId, { route: "PATCH /api/v1/coding-assessments/:id/publish" });
  }
}

export async function addQuestionController(
  request: NextRequest,
  params: Promise<{ id: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await adminLimit(request, "question:create");
    const { id } = assessmentIdParams.parse(await params);
    const body = createQuestionBody.parse(await readJsonBody(request, 1024 * 1024));
    return jsonSuccess(await codingAssessmentService.addQuestion(id, body), "Coding question added", { status: 201, requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/coding-assessments/:id/questions" });
  }
}

export async function updateQuestionController(
  request: NextRequest,
  params: Promise<{ questionId: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await adminLimit(request, "question:update");
    const { questionId } = questionIdParams.parse(await params);
    const body = updateQuestionBody.parse(await readJsonBody(request, 1024 * 1024));
    return jsonSuccess(await codingAssessmentService.updateQuestion(questionId, body), "Coding question updated", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "PUT /api/v1/coding-questions/:questionId" });
  }
}

export async function deleteQuestionController(
  request: NextRequest,
  params: Promise<{ questionId: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await adminLimit(request, "question:delete");
    const { questionId } = questionIdParams.parse(await params);
    return jsonSuccess(await codingAssessmentService.deleteQuestion(questionId), "Coding question removed", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "DELETE /api/v1/coding-questions/:questionId" });
  }
}

export async function startAssessmentController(
  request: NextRequest,
  params: Promise<{ id: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "coding:attempt:start", { maxRequests: 10, windowSeconds: 60 });
    const { id } = assessmentIdParams.parse(await params);
    const { sessionId, isNew } = getOrIssueSessionId(request);
    const result = await codingAssessmentService.start(id, sessionId);
    const response = jsonSuccess(result, "Coding assessment attempt started", { status: 201, requestId });
    if (isNew) attachSessionCookie(response, sessionId);
    return response;
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/coding-assessments/:id/start" });
  }
}

export async function currentAttemptController(
  request: NextRequest,
  params: Promise<{ id: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "coding:attempt:get");
    const { id } = assessmentIdParams.parse(await params);
    const sessionId = requireStudentSession(request);
    return jsonSuccess(await codingAssessmentService.currentAttempt(id, sessionId), "Coding attempt fetched", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "GET /api/v1/coding-assessments/:id/attempt" });
  }
}

export async function finishAssessmentController(
  request: NextRequest,
  params: Promise<{ id: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "coding:attempt:finish", { maxRequests: 20, windowSeconds: 60 });
    const { id } = assessmentIdParams.parse(await params);
    const body = await readJsonBody(request, 16 * 1024);
    if (typeof body !== "object" || body === null || typeof (body as { attemptId?: unknown }).attemptId !== "string") {
      throw new ValidationError("attemptId is required");
    }
    const sessionId = requireStudentSession(request);
    return jsonSuccess(
      await codingAssessmentService.finish(id, (body as { attemptId: string }).attemptId, sessionId),
      "Coding assessment finished",
      { requestId },
    );
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/coding-assessments/:id/finish" });
  }
}

export async function runCodeController(
  request: NextRequest,
  params: Promise<{ questionId: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "coding:run", { maxRequests: 12, windowSeconds: 60 });
    const { questionId } = questionIdParams.parse(await params);
    const body = runCodeBody.parse(await readJsonBody(request, 64 * 1024));
    const sessionId = requireStudentSession(request);
    return jsonSuccess(await codingAssessmentService.run({ ...body, questionId, studentSessionId: sessionId }), "Code executed", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/coding-questions/:questionId/run" });
  }
}

export async function submitCodeController(
  request: NextRequest,
  params: Promise<{ questionId: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "coding:submit", { maxRequests: 10, windowSeconds: 60 });
    const { questionId } = questionIdParams.parse(await params);
    const body = submitCodeBody.parse(await readJsonBody(request, 64 * 1024));
    const sessionId = requireStudentSession(request);
    return jsonSuccess(await codingAssessmentService.submit({ ...body, questionId, studentSessionId: sessionId }), "Code submitted", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/coding-questions/:questionId/submit" });
  }
}

export async function proctorEventController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "coding:proctor-events", { maxRequests: 60, windowSeconds: 60 });
    const body = proctorEventBody.parse(await readJsonBody(request, 16 * 1024));
    const studentSessionId = requireStudentSession(request);
    return jsonSuccess(await codingAssessmentService.recordEvent({ ...body, studentSessionId }), "Proctor event recorded", { status: 201, requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/proctoring/events" });
  }
}

export async function monitorController(request: NextRequest, params: Promise<{ id: string }>, results = false) {
  const requestId = getOrCreateRequestId(request);
  try {
    await adminLimit(request, results ? "results:list" : "monitor:list");
    const { id } = assessmentIdParams.parse(await params);
    const { page, limit } = listQuery.parse(query(request));
    const data = results
      ? await codingAssessmentService.results(id, page, limit)
      : await codingAssessmentService.monitor(id, page, limit);
    return jsonSuccess(data.items, results ? "Assessment results fetched" : "Assessment attempts fetched", { meta: data.meta, requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: results ? "GET coding assessment results" : "GET coding assessment monitor" });
  }
}

export async function exportResultsController(request: NextRequest, params: Promise<{ id: string }>) {
  const requestId = getOrCreateRequestId(request);
  try {
    await adminLimit(request, "results:export");
    const { id } = assessmentIdParams.parse(await params);
    const csv = await codingAssessmentService.exportResults(id);
    const response = new NextResponse(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="coding-assessment-${id}-results.csv"`,
        "cache-control": "private, no-store",
      },
    });
    response.headers.set("x-request-id", requestId);
    return response;
  } catch (error) {
    return jsonError(error, requestId, { route: "GET coding assessment result export" });
  }
}

export async function proctorEventsController(
  request: NextRequest,
  params: Promise<{ assessmentId?: string; attemptId?: string }>,
) {
  const requestId = getOrCreateRequestId(request);
  try {
    await adminLimit(request, "proctoring:events");
    const { assessmentId, attemptId } = await params;
    const parsed = listQuery.parse(query(request));
    const data = attemptId
      ? await codingAssessmentService.eventsForAttempt(attemptId, parsed.page, parsed.limit)
      : await codingAssessmentService.eventsForAssessment(assessmentId ?? "", parsed.page, parsed.limit);
    return jsonSuccess(data.items, "Proctoring events fetched", { meta: data.meta, requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "GET coding assessment proctoring events" });
  }
}
