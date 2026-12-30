"use client";

import { CodingPracticeWorkspace } from "@/components/coding/CodingPracticeWorkspace";
import { getCodingPracticeProblem } from "@/lib/coding-practice-problems";

export function TwoSumPractice() {
  const problem = getCodingPracticeProblem("two-sum");
  if (!problem) return null;
  return <CodingPracticeWorkspace problem={problem} />;
}
