import { CodingExam } from "@/components/coding/CodingExam";

export default async function CodingExamPage({ params }: { params: Promise<{ assessmentId: string; attemptId: string }> }) {
  const { assessmentId, attemptId } = await params;
  return <CodingExam assessmentId={assessmentId} attemptId={attemptId} />;
}
