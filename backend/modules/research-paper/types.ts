import type { Types } from "mongoose";

export const RESEARCH_PAPER_CATEGORIES = [
  "Generative AI",
  "Agentic AI",
  "RAG & Knowledge",
  "Reasoning & Prompting",
  "Safety & Alignment",
  "Multimodal",
] as const;

export type ResearchPaperCategory = (typeof RESEARCH_PAPER_CATEGORIES)[number];

export interface ResearchPaperDocument {
  _id: Types.ObjectId;
  title: string;
  authors: string;
  category: ResearchPaperCategory;
  year: number;
  venue: string;
  summary: string;
  tags: string[];
  arxivId?: string;
  sourceUrl?: string;
  pdfUrl?: string;
  hasUploadedPdf: boolean;
  pdfFileName?: string;
  pdfMimeType?: string;
  pdfSizeBytes?: number;
  pdfData?: Buffer;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResearchPaperDTO {
  id: string;
  title: string;
  authors: string;
  category: ResearchPaperCategory;
  year: number;
  venue: string;
  summary: string;
  tags: string[];
  arxivId?: string;
  sourceUrl?: string;
  pdfUrl?: string;
  downloadUrl: string;
  hasUploadedPdf: boolean;
  pdfFileName?: string;
  pdfSizeBytes?: number;
  origin: "curated" | "uploaded";
  createdAt: string;
}
