import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CodingPracticeWorkspace } from "@/components/coding/CodingPracticeWorkspace";
import { getCodingPracticeProblem } from "@/lib/coding-practice-problems";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const problem = getCodingPracticeProblem(slug);
  if (!problem) return { title: "Coding Problem Not Found | Neytr Academy" };
  return {
    title: `${problem.title} — Coding Practice | Neytr Academy`,
    description: problem.summary,
  };
}

export default async function CodingPracticeProblemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = getCodingPracticeProblem(slug);
  if (!problem) notFound();
  return <CodingPracticeWorkspace problem={problem} />;
}
