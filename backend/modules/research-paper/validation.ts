import { z } from "zod";
import { RESEARCH_PAPER_CATEGORIES } from "./types";

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

const safeHttpUrl = z
  .string()
  .trim()
  .max(600)
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with https:// or http://" },
  );

export const createResearchPaperSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(240),
  authors: z.string().trim().min(2, "Please enter at least one author").max(400),
  category: z.enum(RESEARCH_PAPER_CATEGORIES),
  year: z.coerce.number().int().min(1990).max(2100),
  venue: z.string().trim().max(140).optional().default("arXiv preprint"),
  summary: z.string().trim().min(10, "Summary must be at least 10 characters").max(4000),
  tags: z
    .array(z.string().trim().min(1).max(32))
    .max(8)
    .optional()
    .default([]),
  arxivId: z.string().trim().max(40).optional(),
  sourceUrl: safeHttpUrl.optional(),
  pdfUrl: safeHttpUrl.optional(),
});

export function isValidPdfBuffer(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

export function sanitizePdfFileName(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${slug || "research-paper"}.pdf`;
}

export function parseTagsInput(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
}
