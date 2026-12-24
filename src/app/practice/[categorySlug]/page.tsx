import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { category, categories, relatedTests, metadataFor } from "@/lib/api/catalog";
import { Breadcrumbs, Empty, Links } from "@/components/ui/Navigation";
import { RelatedTests } from "@/components/category/Related";
type Props = { params: Promise<{ categorySlug: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props) {
  const c = await category((await params).categorySlug);
  return metadataFor(c.name, "/practice/" + c.slug, c.description);
}
export default async function Category({ params }: Props) {
  const { categorySlug } = await params;
  const [c, all, tests] = await Promise.all([
    category(categorySlug),
    categories(),
    relatedTests(categorySlug),
  ]);
  return (
    <>
      <Breadcrumbs current={c.name} trail={[["Practice", "/practice"]]} />
      <div className="columns-main">
        <div>
          <h1>{c.name}</h1>
          <p className="lead">{c.description}</p>
          <div className="section-head">
            <h2>Practice topics</h2>
          </div>
          <p className="mb-4 muted">
            Pick a topic and try each question before reading its solution. Bookmark tricky
            questions for revision.
          </p>
          {c.topics.length ? (
            <div className="panel">
              {c.topics.map((t) => (
                <Link key={t.id} className="row-link" href={"/practice/" + c.slug + "/" + t.slug}>
                  <span>{t.name}</span>
                  <span className="muted shrink-0 ml-auto text-sm">
                    {t.questionCount} questions
                  </span>
                  <ChevronRight size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <Empty>No topics available yet.</Empty>
          )}
        </div>
        <aside className="stack">
          <RelatedTests tests={tests.items} />
          <Links
            title="Related categories"
            items={all.filter((a) => a.id !== c.id).map((a) => [a.name, "/practice/" + a.slug])}
          />
        </aside>
      </div>
    </>
  );
}
