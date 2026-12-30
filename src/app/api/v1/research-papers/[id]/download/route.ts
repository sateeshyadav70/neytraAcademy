import { NextRequest, NextResponse } from "next/server";
import { getOrCreateRequestId, jsonError } from "@/lib/responses";
import { ValidationError } from "@/lib/errors";
import { researchPaperService } from "@/modules/research-paper/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);
  try {
    const { id } = await context.params;
    if (!/^[a-f0-9]{24}$/i.test(id)) {
      throw new ValidationError("Invalid research paper ID");
    }
    const payload = await researchPaperService.getDownload(id);

    if (payload.kind === "redirect") {
      return NextResponse.redirect(payload.url, 302);
    }

    return new NextResponse(new Uint8Array(payload.buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${payload.fileName}"`,
        "Content-Length": String(payload.buffer.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    return jsonError(error, requestId, { route: "GET /api/v1/research-papers/[id]/download" });
  }
}
