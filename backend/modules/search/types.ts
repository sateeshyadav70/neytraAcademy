export type SearchEntityType = "all" | "categories" | "questions" | "topics" | "tests" | "articles";

export interface SearchResultItem {
  id: string;
  entityType: "category" | "question" | "topic" | "test" | "article";
  title: string;
  snippet: string;
  href: string;
  badge?: string;
}

export interface SearchResponseData {
  query: string;
  type: SearchEntityType;
  items: SearchResultItem[];
  counts: {
    categories: number;
    questions: number;
    topics: number;
    tests: number;
    articles: number;
  };
}
