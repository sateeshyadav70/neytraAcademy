export const BRAND_PARTS = ["NeyTra", "Academy"] as const;
export const APP_NAME = BRAND_PARTS.join("");
export const APP_TAGLINE = "Original Aptitude, Reasoning & Technical Interview Practice";

export const SESSION_COOKIE_NAME = "prepbix_sid";
export const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const REQUEST_ID_HEADER = "x-request-id";

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_QUESTIONS_LIMIT: 5,
  DEFAULT_LIST_LIMIT: 20,
  DEFAULT_SEARCH_LIMIT: 10,
  DEFAULT_ARTICLES_LIMIT: 12,
  MAX_LIMIT: 50,
} as const;

export const CACHE_TTL = {
  CATEGORIES: 3600,
  TOPICS: 1800,
  QUESTIONS: 600,
  TESTS: 900,
  SEARCH: 300,
  ARTICLES: 1800,
  DISCUSSIONS: 60,
} as const;

export const CACHE_NAMESPACE = {
  CATEGORIES: "categories",
  TOPICS: "topics",
  QUESTIONS: "questions",
  TESTS: "tests",
  SEARCH: "search",
  ARTICLES: "articles",
  discussionsFor: (questionId: string) => `discussions:${questionId}`,
} as const;

export const QUESTION_TYPES = ["single_choice", "true_false", "code_output"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTY_LEVELS = ["easy", "medium", "hard"] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export const ATTEMPT_STATUSES = ["in_progress", "submitted", "expired"] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];

export const DISCUSSION_STATUSES = ["approved", "hidden", "flagged"] as const;
export type DiscussionStatus = (typeof DISCUSSION_STATUSES)[number];

export const ARTICLE_TYPES = [
  "interview_questions",
  "group_discussion",
  "placement_paper",
  "technical_interview",
  "general_knowledge",
  "current_affairs",
] as const;
export type ArticleType = (typeof ARTICLE_TYPES)[number];

export const ARTICLE_TYPE_LABELS: Record<ArticleType, string> = {
  interview_questions: "Interview Questions",
  group_discussion: "Group Discussion Topics",
  placement_paper: "Placement Practice Papers",
  technical_interview: "Technical Interview Prep",
  general_knowledge: "General Knowledge",
  current_affairs: "Current Affairs",
};

