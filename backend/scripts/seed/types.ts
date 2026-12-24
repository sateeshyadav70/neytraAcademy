import type { ArticleType, DifficultyLevel, QuestionType } from "@/lib/constants";
import type { QuestionCodeSnippet, QuestionOption, QuestionTableData } from "@/modules/question/types";
import type { TopicFormula } from "@/modules/topic/types";

export interface SeedCategory {
  name: string;
  slug: string;
  description: string;
  icon: string;
  displayOrder: number;
}

export interface SeedTopic {
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  formulas: TopicFormula[];
  instructions: string;
  displayOrder: number;
}

export interface SeedQuestion {
  seedKey: string;
  categorySlug: string;
  topicSlug: string;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  correctOptionId: string;
  explanation: string;
  difficulty: DifficultyLevel;
  tags: string[];
  codeSnippet?: QuestionCodeSnippet;
  tableData?: QuestionTableData;
}

export interface SeedTest {
  title: string;
  slug: string;
  categorySlug: string;
  description: string;
  selectionMode: "fixed" | "random";
  fixedTopicSlugs?: string[];
  questionCount: number;
  difficulty?: DifficultyLevel;
  durationSeconds: number;
  marksPerQuestion: number;
  negativeMarking: number;
  instructions: string[];
}

export interface SeedArticle {
  title: string;
  slug: string;
  type: ArticleType;
  description: string;
  content: string;
  tags: string[];
  publishedAt: string;
  sourceUrl?: string;
  isFictionalSample: boolean;
}

export interface SeedDiscussion {
  seedKey: string;
  questionSeedKey: string;
  displayName: string;
  message: string;
  parentSeedKey?: string;
}

export interface SeedDataset {
  categories: SeedCategory[];
  topics: SeedTopic[];
  questions: SeedQuestion[];
  tests: SeedTest[];
  articles: SeedArticle[];
  discussions: SeedDiscussion[];
}
