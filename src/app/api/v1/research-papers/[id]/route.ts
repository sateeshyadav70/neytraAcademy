import { NextRequest } from "next/server";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { enforceRateLimit, verifySameOrigin } from "@/lib/security";
import { ValidationError } from "@/lib/errors";
import { researchPaperService } from "@/modules/research-paper/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "research-papers:delete", { maxRequests: 20, windowSeconds: 60 });
    const { id } = await context.params;
    if (!/^[a-f0-9]{24}$/i.test(id)) {
      throw new ValidationError("Invalid research paper ID");
    }
    const deleted = await researchPaperService.remove(id);
    return jsonSuccess(deleted, "Research paper removed", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "DELETE /api/v1/research-papers/[id]" });
  }
}
