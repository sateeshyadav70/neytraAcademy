import Link from "next/link";
import { SearchBox } from "@/components/search/SearchBox";
import { Breadcrumbs, Empty, Pagination } from "@/components/ui/Navigation";
import { searchService } from "@/modules/search/service";
import { searchQuerySchema } from "@/modules/search/validation";
import { single, pageNumber, type Query } from "@/lib/utilities/routes";

export const metadata = { title: "Search", robots: { index: false } };
export default async function SearchPage({ searchParams }: { searchParams: Query }) {
  const params = await searchParams;
  const q = single(params.q).trim().slice(0, 100);
  const type = searchQuerySchema.shape.type.catch("all").parse(params.type);
  const result =
    q.length >= 2
      ? await searchService.search({ q, type, page: pageNumber(params.page), limit: 10 })
      : null;
  const base = "/search?q=" + encodeURIComponent(q) + "&type=";
  return (
    <>
      <Breadcrumbs current="Search" />
      <h1>Search</h1>
      <div className="mt-5 mb-6 max-w-2xl">
        <SearchBox initial={q} key={q} />
      </div>
      {!result ? (
        <Empty>Enter at least two characters to find a topic, question, test or article.</Empty>
      ) : (
        <>
          <div className="actions mb-5">
            {["all", "categories", "topics", "questions", "tests", "articles"].map((t) => (
              <Link
                className={"btn capitalize " + (t === type ? "primary" : "")}
                key={t}
                href={base + t}
              >
                {t}
              </Link>
            ))}
          </div>
          <h2 className="mb-4">
            Found {result.meta.total} results for “{q}”
          </h2>
          {!result.data.items.length ? (
            <Empty>Try another search term or choose a different category.</Empty>
          ) : (
            <div className="panel">
              {result.data.items.map((item) => (
                <Link className="block pad listing" key={item.id} prefetch={false} href={item.href}>
                  <small className="eyebrow">{item.entityType}</small>
                  <h3>{item.title}</h3>
                  <p className="muted">{item.snippet}</p>
                </Link>
              ))}
            </div>
          )}
          <Pagination meta={result.meta} base={base + type} />
        </>
      )}
    </>
  );
}
