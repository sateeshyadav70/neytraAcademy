import { SEED_ARTICLES } from "./data/articles";
import { SEED_CATEGORIES } from "./data/categories";
import { generateSeedDiscussions } from "./data/discussions";
import { SEED_TESTS } from "./data/tests";
import { SEED_TOPICS } from "./data/topics";
import { generateDomainQuestions } from "./factories/domain-questions";
import { generateMathAndDIQuestions } from "./factories/math-generators";
import type { SeedDataset } from "./types";

export function buildSeedDataset(): SeedDataset {
  const questions = [...generateMathAndDIQuestions(), ...generateDomainQuestions()];
  const discussions = generateSeedDiscussions(questions.map((q) => q.seedKey));

  return {
    categories: SEED_CATEGORIES,
    topics: SEED_TOPICS,
    questions,
    tests: SEED_TESTS,
    articles: SEED_ARTICLES,
    discussions,
  };
}
