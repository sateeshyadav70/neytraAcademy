import { APP_NAME } from "@/lib/constants";
import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { NotFoundError } from "@/lib/errors";
import { slugSchema } from "@/lib/validation";
import { categoryService } from "@/modules/category/service";
import { topicService } from "@/modules/topic/service";
import { testService } from "@/modules/test/service";
import { articleService } from "@/modules/article/service";
import type { Metadata } from "next";

export async function found<T>(result: Promise<T>) {
  try {
    return await result;
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
}
export function valid(slug: string) {
  if (!slugSchema.safeParse(slug).success) notFound();
  return slug;
}
export const categories = cache(() => categoryService.listCategories());
export const category = cache((slug: string) =>
  found(categoryService.getCategoryBySlug(valid(slug))),
);
export const topics = cache((slug?: string) =>
  found(topicService.listTopics(slug ? valid(slug) : undefined)),
);
export const getTest = cache((slug: string) => found(testService.getTestBySlug(valid(slug))));
export const article = cache((slug: string) => found(articleService.getArticleBySlug(valid(slug))));
export const relatedTests = cache((slug: string) =>
  found(testService.listTests({ categorySlug: valid(slug), page: 1, limit: 4 })),
);
export function metadataFor(title: string, path: string, description?: string): Metadata {
  return {
    title,
    ...(description ? { description } : {}),
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: APP_NAME, type: "website" },
  };
}
