import Link from "next/link";
import { notFound } from "next/navigation";
import { articleService } from "@/modules/article/service";
import { Breadcrumbs, Empty, Pagination, Links } from "@/components/ui/Navigation";
import { ARTICLE_TYPE_LABELS, ARTICLE_TYPES, type ArticleType } from "@/lib/constants";
import { article, metadataFor } from "@/lib/api/catalog";
import { articlePath, pageNumber, paged, sections, type Query } from "@/lib/utilities/routes";
import type { ArticleSummaryDTO } from "@/modules/article/types";

function ArticleInfo({ item }: { item: ArticleSummaryDTO }) {
  return (
    <div className="actions text-sm muted mb-2">
      <span className="eyebrow">{ARTICLE_TYPE_LABELS[item.type]}</span>
      <time dateTime={item.publishedAt}>
        {new Date(item.publishedAt).toLocaleDateString("en-GB", {
          dateStyle: "medium",
          timeZone: "UTC",
        })}
      </time>
      {item.isFictionalSample && <strong className="text-amber-800">Fictional sample</strong>}
    </div>
  );
}
function Sections({ type }: { type?: ArticleType }) {
  return (
    <Links
      title="Explore articles"
      items={[
        ["All articles", "/articles"],
        ...ARTICLE_TYPES.filter((t) => t !== type).map((t): [string, string] => [
          ARTICLE_TYPE_LABELS[t],
          "/" + sections[t],
        ]),
      ]}
    />
  );
}

export function library(type?: ArticleType) {
  const base = type ? "/" + sections[type] : "/articles";
  const title = type ? ARTICLE_TYPE_LABELS[type] : "All articles";
  return {
    async generateMetadata({ searchParams }: { searchParams: Query }) {
      return metadataFor(title, paged(base, pageNumber((await searchParams).page)));
    },
    async Page({ searchParams }: { searchParams: Query }) {
      const { items, meta } = await articleService.listArticles({
        page: pageNumber((await searchParams).page),
        limit: 10,
        type,
      });
      return (
        <>
          <Breadcrumbs current={title} />
          <div className="columns-main">
            <div>
              <h1 className="mb-5">{title}</h1>
              {items.length ? (
                <div className="panel">
                  {items.map((item) => (
                    <Link
                      prefetch={false}
                      key={item.id}
                      href={articlePath(item)}
                      className="block listing pad"
                    >
                      <ArticleInfo item={item} />
                      <h2>{item.title}</h2>
                      <p className="muted mt-2">{item.description}</p>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty>No articles on this page.</Empty>
              )}
              <Pagination base={base} meta={meta} />
            </div>
            <aside>
              <Sections type={type} />
            </aside>
          </div>
        </>
      );
    },
  };
}

type Detail = { params: Promise<{ slug: string }> };
export function reader(type?: ArticleType) {
  async function load({ params }: Detail) {
    const item = await article((await params).slug);
    if (type && item.type !== type) notFound();
    return item;
  }
  return {
    async generateMetadata(props: Detail) {
      const item = await load(props);
      return metadataFor(item.title, articlePath(item), item.description);
    },
    async Page(props: Detail) {
      const item = await load(props);
      return (
        <>
          <Breadcrumbs
            trail={[[ARTICLE_TYPE_LABELS[item.type], "/" + sections[item.type]]]}
            current={item.title}
          />
          <div className="columns-main">
            <article className="reading">
              <ArticleInfo item={item} />
              <h1>{item.title}</h1>
              <p className="lead">{item.description}</p>
              {item.content.split(/\n\n+/).map((p, i) => (
                <p key={i} className="whitespace-pre-line mb-5">
                  {p
                    .split(/(\*[^*]+\*)/)
                    .map((s, j) => (j % 2 ? <em key={j}>{s.slice(1, -1)}</em> : s))}
                </p>
              ))}
              {item.sourceUrl && /^https?:\/\//.test(item.sourceUrl) && (
                <a href={item.sourceUrl} rel="noreferrer">
                  Read original source
                </a>
              )}
            </article>
            <aside>
              <Sections type={item.type} />
            </aside>
          </div>
        </>
      );
    },
  };
}
