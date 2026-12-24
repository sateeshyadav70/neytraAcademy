import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { objectIdSchema } from "@/lib/validation";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { verifySessionCookieValue } from "@/lib/security/session";
import { attemptService } from "@/modules/attempt/service";
import { testService } from "@/modules/test/service";
import { ConflictError, ForbiddenError, UnauthorizedError, NotFoundError } from "@/lib/errors";
import { formatDuration } from "@/lib/utilities/time";
import { Review } from "@/components/result/Review";
export const dynamic = "force-dynamic";
export const metadata = { title: "Test results", robots: { index: false, follow: false } };
export default async function Result({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  if (!objectIdSchema.safeParse(attemptId).success) notFound();
  const session = verifySessionCookieValue((await cookies()).get(SESSION_COOKIE_NAME)?.value);
  const r = await attemptService.getAttemptResult(attemptId, session).catch((e) => {
    if (e instanceof ConflictError) redirect("/attempt/" + attemptId);
    if (e instanceof NotFoundError) notFound();
    if (e instanceof UnauthorizedError || e instanceof ForbiddenError) return null;
    throw e;
  });
  if (!r)
    return (
      <section className="pad panel mt-8">
        <h1>Private results</h1>
        <p className="lead">
          Open these results in the browser where you started the test with the original session
          cookie.
        </p>
        <Link href="/online-test">Browse tests</Link>
      </section>
    );
  const test = await testService.getTestBySlug(r.testSlug).catch((e) => {
    if (e instanceof NotFoundError) return null;
    throw e;
  });
  return (
    <div className="stack mt-7">
      <span className="eyebrow">
        {r.status === "expired" ? "Time expired · automatically submitted" : "Test results"}
      </span>
      <h1>{r.testTitle}</h1>
      <dl className="panel pad grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-6">
        {Object.entries({
          "Total score": r.score + " / " + r.totalMarks,
          Percentage: r.percentage + "%",
          Questions: r.totalQuestions,
          Attempted: r.attemptedCount,
          Accuracy: r.accuracy + "%",
          "Time taken": formatDuration(r.timeTakenSeconds),
        }).map(([k, v]) => (
          <div key={k}>
            <dt className="muted">{k}</dt>
            <dd className="text-xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="actions">
        {test && (
          <Link className="btn primary" href={"/online-test/" + r.testSlug}>
            Retake Test
          </Link>
        )}
        <Link
          className="btn"
          href={test?.categorySlug ? "/practice/" + test.categorySlug : "/practice"}
        >
          Practice Related Topics
        </Link>
        <Link className="btn" href="/">
          Return Home
        </Link>
      </div>
      <Review result={r} />
    </div>
  );
}
