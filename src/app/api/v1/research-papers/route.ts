import { NextRequest } from "next/server";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { enforceRateLimit, verifySameOrigin } from "@/lib/security";
import { ValidationError } from "@/lib/errors";
import { readJsonBody } from "@/lib/validation/body";
import { researchPaperService } from "@/modules/research-paper/service";
import { RESEARCH_PAPER_CATEGORIES, type ResearchPaperCategory } from "@/modules/research-paper/types";
import {
  createResearchPaperSchema,
  MAX_PDF_BYTES,
  parseTagsInput,
} from "@/modules/research-paper/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    const { searchParams } = new URL(request.url);
    const rawCategory = searchParams.get("category") ?? "";
    const category = (RESEARCH_PAPER_CATEGORIES as readonly string[]).includes(rawCategory)
      ? (rawCategory as ResearchPaperCategory)
      : undefined;
    const query = searchParams.get("q") ?? undefined;
    const items = await researchPaperService.list({ category, query, limit: 100 });
    return jsonSuccess(items, "Research papers retrieved", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "GET /api/v1/research-papers" });
  }
}

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "research-papers:create", { maxRequests: 20, windowSeconds: 60 });

    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawFile = formData.get("pdfFile");
      let pdfFile: { buffer: Buffer; originalName: string; mimeType: string } | undefined;

      if (rawFile && typeof rawFile === "object" && "arrayBuffer" in rawFile && rawFile.size > 0) {
        if (rawFile.size > MAX_PDF_BYTES) {
          throw new ValidationError("PDF file must be 10 MB or smaller");
        }
        const arrayBuffer = await rawFile.arrayBuffer();
        pdfFile = {
          buffer: Buffer.from(arrayBuffer),
          originalName: rawFile.name || "research-paper.pdf",
          mimeType: rawFile.type || "application/pdf",
        };
      }

      const parsed = createResearchPaperSchema.parse({
        title: String(formData.get("title") ?? ""),
        authors: String(formData.get("authors") ?? ""),
        category: String(formData.get("category") ?? ""),
        year: formData.get("year") ?? new Date().getFullYear(),
        venue: String(formData.get("venue") ?? "arXiv preprint"),
        summary: String(formData.get("summary") ?? ""),
        tags: parseTagsInput(String(formData.get("tags") ?? "")),
        arxivId: String(formData.get("arxivId") ?? "") || undefined,
        sourceUrl: String(formData.get("sourceUrl") ?? "") || undefined,
        pdfUrl: String(formData.get("pdfUrl") ?? "") || undefined,
      });

      const created = await researchPaperService.create({ ...parsed, pdfFile });
      return jsonSuccess(created, "Research paper added", { requestId, status: 201 });
    }

    const body = await readJsonBody(request, 64 * 1024);
    const parsed = createResearchPaperSchema.parse(body);
    const created = await researchPaperService.create(parsed);
    return jsonSuccess(created, "Research paper added", { requestId, status: 201 });
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/research-papers" });
  }
}
