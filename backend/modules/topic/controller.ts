import { NextRequest } from "next/server";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { enforceRateLimit } from "@/lib/security";
import { searchParamsToObject } from "@/lib/validation";
import { topicService } from "./service";
import { listTopicsQuerySchema, topicIdParamSchema } from "./validation";

export async function listTopicsController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "topics:list");
    const parsed = listTopicsQuerySchema.parse(searchParamsToObject(request.nextUrl.searchParams));
    const topics = await topicService.listTopics(parsed.category);
    return jsonSuccess(topics, "Topics fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/topics" });
  }
}

export async function getTopicByIdController(request: NextRequest, params: { id: string }) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "topics:detail");
    const parsed = topicIdParamSchema.parse(params);
    const topic = await topicService.getTopicById(parsed.id);
    return jsonSuccess(topic, "Topic fetched successfully", { requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/topics/:id" });
  }
}
