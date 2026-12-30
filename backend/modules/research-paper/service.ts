import { connectToDatabase } from "@/lib/database/mongoose";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { ResearchPaperModel } from "./model";
import { generateSummaryPdfBuffer } from "./pdf";
import type { ResearchPaperCategory, ResearchPaperDTO, ResearchPaperDocument } from "./types";
import { isValidPdfBuffer, MAX_PDF_BYTES, sanitizePdfFileName } from "./validation";

function toDto(doc: ResearchPaperDocument): ResearchPaperDTO {
  const id = String(doc._id);
  return {
    id,
    title: doc.title,
    authors: doc.authors,
    category: doc.category,
    year: doc.year,
    venue: doc.venue || "arXiv preprint",
    summary: doc.summary,
    tags: doc.tags ?? [],
    arxivId: doc.arxivId,
    sourceUrl: doc.sourceUrl,
    pdfUrl: doc.pdfUrl,
    downloadUrl: `/api/v1/research-papers/${id}/download`,
    hasUploadedPdf: Boolean(doc.hasUploadedPdf),
    pdfFileName: doc.pdfFileName,
    pdfSizeBytes: doc.pdfSizeBytes,
    origin: "uploaded",
    createdAt: doc.createdAt.toISOString(),
  };
}

export const researchPaperService = {
  async list(params: { category?: ResearchPaperCategory; query?: string; limit?: number } = {}) {
    await connectToDatabase();
    const filter: Record<string, unknown> = {};
    if (params.category) filter.category = params.category;
    if (params.query?.trim()) {
      const escaped = params.query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(escaped, "i");
      filter.$or = [{ title: rx }, { authors: rx }, { summary: rx }, { tags: rx }];
    }
    const docs = await ResearchPaperModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(100, Math.max(1, params.limit ?? 50)))
      .lean<ResearchPaperDocument[]>();
    return docs.map(toDto);
  },

  async create(input: {
    title: string;
    authors: string;
    category: ResearchPaperCategory;
    year: number;
    venue?: string;
    summary: string;
    tags?: string[];
    arxivId?: string;
    sourceUrl?: string;
    pdfUrl?: string;
    pdfFile?: { buffer: Buffer; originalName: string; mimeType: string };
  }): Promise<ResearchPaperDTO> {
    await connectToDatabase();

    let pdfPayload:
      | {
          hasUploadedPdf: true;
          pdfFileName: string;
          pdfMimeType: string;
          pdfSizeBytes: number;
          pdfData: Buffer;
        }
      | { hasUploadedPdf: false } = { hasUploadedPdf: false };

    if (input.pdfFile) {
      if (input.pdfFile.buffer.length > MAX_PDF_BYTES) {
        throw new ValidationError("PDF file must be 10 MB or smaller");
      }
      if (!isValidPdfBuffer(input.pdfFile.buffer)) {
        throw new ValidationError("Uploaded file is not a valid PDF document");
      }
      pdfPayload = {
        hasUploadedPdf: true,
        pdfFileName: sanitizePdfFileName(input.pdfFile.originalName.replace(/\.pdf$/i, "") || input.title),
        pdfMimeType: "application/pdf",
        pdfSizeBytes: input.pdfFile.buffer.length,
        pdfData: input.pdfFile.buffer,
      };
    }

    const created = await ResearchPaperModel.create({
      title: input.title,
      authors: input.authors,
      category: input.category,
      year: input.year,
      venue: input.venue || "arXiv preprint",
      summary: input.summary,
      tags: input.tags ?? [],
      arxivId: input.arxivId || undefined,
      sourceUrl: input.sourceUrl || undefined,
      pdfUrl: input.pdfUrl || undefined,
      ...pdfPayload,
    });

    const plain = created.toObject() as ResearchPaperDocument;
    return toDto(plain);
  },

  async remove(id: string): Promise<{ id: string; deleted: boolean }> {
    await connectToDatabase();
    const deleted = await ResearchPaperModel.findByIdAndDelete(id).lean();
    if (!deleted) throw new NotFoundError("Research paper was not found");
    return { id, deleted: true };
  },

  async getDownload(id: string): Promise<
    | { kind: "buffer"; buffer: Buffer; fileName: string }
    | { kind: "redirect"; url: string }
  > {
    await connectToDatabase();
    const doc = await ResearchPaperModel.findById(id)
      .select("+pdfData")
      .lean<ResearchPaperDocument | null>();
    if (!doc) throw new NotFoundError("Research paper was not found");

    const fileName = doc.pdfFileName || sanitizePdfFileName(doc.title);
    if (doc.hasUploadedPdf && doc.pdfData && doc.pdfData.length > 0) {
      return { kind: "buffer", buffer: Buffer.from(doc.pdfData), fileName };
    }
    if (doc.pdfUrl) {
      return { kind: "redirect", url: doc.pdfUrl };
    }
    return {
      kind: "buffer",
      buffer: generateSummaryPdfBuffer({
        title: doc.title,
        authors: doc.authors,
        category: doc.category,
        year: doc.year,
        venue: doc.venue,
        summary: doc.summary,
        tags: doc.tags ?? [],
        arxivId: doc.arxivId,
        sourceUrl: doc.sourceUrl,
        pdfUrl: doc.pdfUrl,
      }),
      fileName,
    };
  },
};
