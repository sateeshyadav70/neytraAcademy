import { NextRequest } from "next/server";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { enforceRateLimit } from "@/lib/security";
import { searchParamsToObject } from "@/lib/validation";
import { searchService } from "./service";
import { searchQuerySchema } from "./validation";

export async function searchController(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    await enforceRateLimit(request, "search", { maxRequests: 40, windowSeconds: 60 });
    const parsed = searchQuerySchema.parse(searchParamsToObject(request.nextUrl.searchParams));
    const { data, meta } = await searchService.search(parsed);
    return jsonSuccess(data, "Search completed successfully", { meta, requestId });
  } catch (err) {
    return jsonError(err, requestId, { route: "GET /api/v1/search" });
  }
}
