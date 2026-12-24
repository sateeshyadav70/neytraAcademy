import { TestEngine } from "@/components/shared/TestEngine";
import { notFound } from "next/navigation";
import { objectIdSchema } from "@/lib/validation";
export const dynamic = "force-dynamic";
export const metadata = { title: "Timed test", robots: { index: false, follow: false } };
export default async function Attempt({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  if (!objectIdSchema.safeParse(attemptId).success) notFound();
  return <TestEngine key={attemptId} attemptId={attemptId} />;
}
