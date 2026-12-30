import mongoose, { Schema, type Model } from "mongoose";
import { RESEARCH_PAPER_CATEGORIES, type ResearchPaperDocument } from "./types";

const researchPaperSchema = new Schema<ResearchPaperDocument>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 240 },
    authors: { type: String, required: true, trim: true, minlength: 2, maxlength: 400 },
    category: { type: String, enum: RESEARCH_PAPER_CATEGORIES, required: true },
    year: { type: Number, required: true, min: 1990, max: 2100 },
    venue: { type: String, trim: true, maxlength: 140, default: "arXiv preprint" },
    summary: { type: String, required: true, trim: true, minlength: 10, maxlength: 4000 },
    tags: { type: [String], default: [] },
    arxivId: { type: String, trim: true, maxlength: 40, default: undefined },
    sourceUrl: { type: String, trim: true, maxlength: 600, default: undefined },
    pdfUrl: { type: String, trim: true, maxlength: 600, default: undefined },
    hasUploadedPdf: { type: Boolean, required: true, default: false },
    pdfFileName: { type: String, trim: true, maxlength: 200, default: undefined },
    pdfMimeType: { type: String, trim: true, maxlength: 100, default: undefined },
    pdfSizeBytes: { type: Number, min: 0, max: 10 * 1024 * 1024, default: undefined },
    pdfData: { type: Buffer, select: false, default: undefined },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "researchpapers",
  },
);

researchPaperSchema.index({ category: 1, year: -1, createdAt: -1 }, { name: "idx_paper_cat_year" });
researchPaperSchema.index({ createdAt: -1 }, { name: "idx_paper_created" });

export const ResearchPaperModel: Model<ResearchPaperDocument> =
  (mongoose.models.ResearchPaper as Model<ResearchPaperDocument> | undefined) ??
  mongoose.model<ResearchPaperDocument>("ResearchPaper", researchPaperSchema);
