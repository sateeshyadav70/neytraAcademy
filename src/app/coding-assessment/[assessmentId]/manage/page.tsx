import { AdminAssessmentManager } from "@/components/coding/AdminAssessmentManager";

export default async function AssessmentManagePage({ params }: { params: Promise<{ assessmentId: string }> }) {
  const { assessmentId } = await params;
  return <AdminAssessmentManager assessmentId={assessmentId} />;
}
