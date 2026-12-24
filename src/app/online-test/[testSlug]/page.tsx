import { getTest, metadataFor } from "@/lib/api/catalog";
import { Breadcrumbs } from "@/components/ui/Navigation";
import { StartTestButton } from "@/components/shared/StartTestButton";
import { TestFacts } from "@/components/test/TestFacts";
type Props = { params: Promise<{ testSlug: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props) {
  const t = await getTest((await params).testSlug);
  return metadataFor(t.title, "/online-test/" + t.slug, t.description);
}
export default async function Instructions({ params }: Props) {
  const t = await getTest((await params).testSlug);
  return (
    <>
      <Breadcrumbs current={t.title} trail={[["Online Tests", "/online-test"]]} />
      <div className="columns-main">
        <div>
          <h1>{t.title}</h1>
          <p className="lead">{t.description}</p>
          <section className="panel pad">
            <h2>Test instructions</h2>
            <ol className="space-y-3 mt-4 list-decimal pl-5">
              {t.instructions.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="panel pad stack">
          <h2>Test overview</h2>
          <TestFacts test={t} />
          <p>
            Each correct answer earns {t.marksPerQuestion}{" "}
            {t.marksPerQuestion === 1 ? "mark" : "marks"}.{" "}
            {t.negativeMarking
              ? "Each wrong answer costs " + t.negativeMarking + " marks."
              : "No negative marking."}
          </p>
          <StartTestButton slug={t.slug} />
        </aside>
      </div>
    </>
  );
}
