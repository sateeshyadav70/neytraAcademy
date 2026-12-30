import { CodingPracticeWorkspace } from "@/components/coding/CodingPracticeWorkspace";
import { getCodingPracticeProblem } from "@/lib/coding-practice-problems";

export const metadata = {
  title: "Two Sum Coding Practice | Neytr Academy",
  description:
    "Solve Two Sum in your preferred programming language and run the test cases in the browser.",
};

export default function TwoSumPage() {
  const problem = getCodingPracticeProblem("two-sum")!;
  return <CodingPracticeWorkspace problem={problem} />;
}
