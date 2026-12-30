import type { Metadata } from "next";
import { ResearchPapersHub } from "@/components/research/ResearchPapersHub";

export const metadata: Metadata = {
  title: "Research Papers — Generative AI & Agentic AI",
  description:
    "Browse, add, and download Generative AI, Agentic AI, RAG, and LLM reasoning research papers as PDFs.",
};

export default function ResearchPapersPage() {
  return <ResearchPapersHub />;
}
