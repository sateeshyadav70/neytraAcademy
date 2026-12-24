import Link from "next/link";
import { notFound } from "next/navigation";
import { topics, relatedTests, metadataFor } from "@/lib/api/catalog";
import { topicPath, paged, pageNumber, type Query } from "@/lib/utilities/routes";
import { Breadcrumbs, Empty, Links, Pagination } from "@/components/ui/Navigation";
import { RelatedTests } from "@/components/category/Related";
import { PracticeWorkspace, PrintButton } from "@/components/shared/PracticeWorkspace";
import { questionService } from "@/modules/question/service";
import { DIFFICULTY_LEVELS, PAGINATION } from "@/lib/constants";
type Params = { categorySlug: string; topicSlug: string };
type Props = { params: Promise<Params>; searchParams: Query };
export const dynamic = "force-dynamic";
async function load({ categorySlug, topicSlug }: Params) {
  const list = await topics(categorySlug);
  const topic = list.find((t) => t.slug === topicSlug);
  if (!topic) notFound();
  return { topic, list };
}
export async function generateMetadata({ params, searchParams }: Props) {
  const { topic } = await load(await params);
  const page = pageNumber((await searchParams).page);
  return metadataFor(
    topic.name + " practice" + (page > 1 ? " · " + page : ""),
    paged(topicPath(topic), page),
    topic.description,
  );
}
export default async function Topic({ params, searchParams }: Props) {
  const route = await params;
  const { topic: t, list } = await load(route);
  const query = await searchParams;
  const page = pageNumber(query.page);
  const difficulty = DIFFICULTY_LEVELS.find((d) => query.difficulty === d);
  const [{ items, meta }, tests] = await Promise.all([
    questionService.listQuestions({
      topicId: t.id,
      limit: PAGINATION.DEFAULT_QUESTIONS_LIMIT,
      page,
      difficulty,
    }),
    relatedTests(route.categorySlug),
  ]);
  if (page > meta.totalPages) notFound();
  const path = topicPath(t);
  const base = path + (difficulty ? "?difficulty=" + difficulty : "");
  return (
    <>
      <Breadcrumbs
        trail={[
          ["Practice", "/practice"],
          [t.categoryName!, "/practice/" + route.categorySlug],
        ]}
        current={t.name}
      />
      <div className="columns-main">
        <div>
          <div className="flex flex-wrap justify-between gap-3">
            <h1>{t.name}</h1>
            {items.length > 0 && <PrintButton />}
          </div>
          <p className="lead">{t.description}</p>
          <details className="panel mb-4 no-print">
            <summary className="pad font-semibold">
              {t.formulas.length ? "Important formulas & instructions" : "Practice instructions"}
            </summary>
            <div className="px-5 pb-5 space-y-3">
              <p>{t.instructions}</p>
              {t.formulas.map((f) => (
                <div key={f.label}>
                  <strong>{f.label}</strong>
                  <p className="font-mono text-green-800">{f.expression}</p>
                  {f.note && <p>{f.note}</p>}
                </div>
              ))}
            </div>
          </details>
          <nav aria-label="Difficulty" className="actions mb-4 no-print">
            {["all", ...DIFFICULTY_LEVELS].map((d) => (
              <Link
                key={d}
                href={d === "all" ? path : path + "?difficulty=" + d}
                className={"btn capitalize " + ((difficulty ?? "all") === d ? "primary" : "")}
              >
                {d}
              </Link>
            ))}
          </nav>
          <nav aria-label="Exercises" className="actions mb-4">
            <strong>Exercise</strong>
            {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                aria-current={n === page ? "page" : undefined}
                className={"btn " + (n === page ? "primary" : "")}
                href={paged(base, n)}
              >
                {n}
              </Link>
            ))}
          </nav>
          {items.length ? (
            <PracticeWorkspace
              key={paged(base, page)}
              questions={items}
              topicName={t.name}
              offset={(page - 1) * meta.limit}
            />
          ) : (
            <Empty>
              No questions match this difficulty. <Link href={path}>See all questions</Link>
            </Empty>
          )}
          <Pagination meta={meta} base={base} />
        </div>
        <aside className="stack">
          <Links
            title="Related topics"
            items={list.filter((a) => a.id !== t.id).map((a) => [a.name, topicPath(a)])}
          />
          <RelatedTests tests={tests.items} />
        </aside>
      </div>
    </>
  );
}
