import type { ArticleType } from "@/lib/constants";
export const sections: Partial<Record<ArticleType, string>> = {
  interview_questions: "interview",
  placement_paper: "placement-papers",
  group_discussion: "group-discussion",
  current_affairs: "current-affairs",
  technical_interview: "technical-interview",
  general_knowledge: "general-knowledge",
};
export function articlePath(article: { type: ArticleType; slug: string }) {
  return "/" + (sections[article.type] ?? "articles") + "/" + article.slug;
}
export function topicPath(topic: { categorySlug?: string; slug: string }) {
  return "/practice/" + topic.categorySlug + "/" + topic.slug;
}
export type Query = Promise<Record<string, string | string[] | undefined>>;
export function single(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}
export function pageNumber(value: string | string[] | undefined) {
  const n = Number(single(value));
  return Number.isInteger(n) && n > 0 && n <= 10000 ? n : 1;
}
export function paged(url: string, page: number) {
  return page === 1 ? url : url + (url.includes("?") ? "&" : "?") + "page=" + page;
}
