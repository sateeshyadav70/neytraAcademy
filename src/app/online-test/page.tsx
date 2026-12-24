import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { categories, found, valid, metadataFor } from "@/lib/api/catalog";
import { Breadcrumbs, Empty, Pagination } from "@/components/ui/Navigation";
import { TestFacts } from "@/components/test/TestFacts";
import { testService } from "@/modules/test/service";
import { pageNumber, single, paged, type Query } from "@/lib/utilities/routes";
export const dynamic = "force-dynamic";
async function filters(query: Query) {
  const params = await query;
  const slug = single(params.category);
  const categorySlug = slug ? valid(slug) : undefined;
  return {
    categorySlug,
    page: pageNumber(params.page),
    base: "/online-test" + (slug ? "?category=" + slug : ""),
  };
}
export async function generateMetadata({ searchParams }: { searchParams: Query }) {
  const { base, page } = await filters(searchParams);
  return metadataFor("Online Tests", paged(base, page));
}
export default async function Tests({ searchParams }: { searchParams: Query }) {
  const { categorySlug, page, base } = await filters(searchParams);
  const [cats, { items, meta }] = await Promise.all([
    categories(),
    found(testService.listTests({ categorySlug, page, limit: 12 })),
  ]);
  return (
    <>
      <Breadcrumbs current="Online Tests" />
      <h1>Online Tests</h1>
      <p className="lead">
        Select a test to read the instructions. The timer starts after you confirm.
      </p>
      <nav aria-label="Test category" className="actions mb-6">
        <Link href="/online-test" className={"btn " + (!categorySlug ? "primary" : "")}>
          All tests
        </Link>
        {cats.map((c) => (
          <Link
            className={"btn " + (categorySlug === c.slug ? "primary" : "")}
            key={c.id}
            href={"/online-test?category=" + c.slug}
          >
            {c.name}
          </Link>
        ))}
      </nav>
      {!items.length && <Empty>No tests on this page.</Empty>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((t) => (
          <article key={t.id} className="panel pad flex flex-col items-start gap-3">
            <div className="flex flex-wrap w-full justify-between gap-2">
              <span className="eyebrow">{t.categoryName}</span>
              <span className="badge">{t.selectionMode === "random" ? "Randomized" : "Fixed"}</span>
            </div>
            <h2>{t.title}</h2>
            <div className="mt-auto">
              <TestFacts test={t} />
            </div>
            <Link href={"/online-test/" + t.slug} className="btn outline-green">
              Start Test <ArrowRight />
            </Link>
          </article>
        ))}
      </div>
      <Pagination base={base} meta={meta} />
    </>
  );
}
