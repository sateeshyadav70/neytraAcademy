import type { MetadataRoute } from "next";
import { getAppOrigin } from "@/config/env";
import { categories, topics } from "@/lib/api/catalog";
import { sections, articlePath, topicPath } from "@/lib/utilities/routes";
import { articleService } from "@/modules/article/service";
import { testService } from "@/modules/test/service";
export const dynamic = "force-dynamic";
async function paths(read: (page: number) => Promise<{ paths: string[]; pages: number }>) {
  const result: string[] = [];
  for (let page = 1; ; page++) {
    const batch = await read(page);
    result.push(...batch.paths);
    if (page >= batch.pages) return result;
  }
}
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cats, list, tests, articles] = await Promise.all([
    categories(),
    topics(),
    paths(async (page) => {
      const { items, meta } = await testService.listTests({ page, limit: 50 });
      return { paths: items.map((t) => "/online-test/" + t.slug), pages: meta.totalPages };
    }),
    paths(async (page) => {
      const { items, meta } = await articleService.listArticles({ page, limit: 50 });
      return { paths: items.map(articlePath), pages: meta.totalPages };
    }),
  ]);
  const origin = getAppOrigin();
  return [
    "/",
    "/practice",
    "/online-test",
    "/articles",
    ...Object.values(sections).map((s) => "/" + s),
    ...cats.map((c) => "/practice/" + c.slug),
    ...list.filter((t) => t.categorySlug).map(topicPath),
    ...tests,
    ...articles,
  ].map((path) => ({
    url: new URL(path, origin).href,
  }));
}
