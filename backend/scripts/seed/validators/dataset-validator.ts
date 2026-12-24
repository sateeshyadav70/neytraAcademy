import type { SeedDataset } from "../types";

export interface ValidationReport {
  valid: boolean;
  errors: string[];
  stats: {
    categories: number;
    topics: number;
    questions: number;
    tests: number;
    articles: number;
    discussions: number;
  };
}

export function validateSeedDataset(dataset: SeedDataset): ValidationReport {
  const errors: string[] = [];

  const categorySlugs = new Set<string>();
  for (const c of dataset.categories) {
    if (categorySlugs.has(c.slug)) {
      errors.push(`Duplicate category slug: ${c.slug}`);
    }
    categorySlugs.add(c.slug);
  }

  const topicCompositeKeys = new Set<string>();
  const prompts = new Set<string>();
  for (const t of dataset.topics) {
    if (!categorySlugs.has(t.categorySlug)) {
      errors.push(
        `Topic '${t.slug}' references unknown category '${t.categorySlug}'`,
      );
    }
    const ck = `${t.categorySlug}::${t.slug}`;
    if (topicCompositeKeys.has(ck)) {
      errors.push(`Duplicate topic key: ${ck}`);
    }
    topicCompositeKeys.add(ck);
  }

  const questionSeedKeys = new Set<string>();
  for (const q of dataset.questions) {
    if (questionSeedKeys.has(q.seedKey)) {
      errors.push(`Duplicate question seedKey: ${q.seedKey}`);
    }
    questionSeedKeys.add(q.seedKey);

    if (!topicCompositeKeys.has(`${q.categorySlug}::${q.topicSlug}`)) {
      errors.push(
        `Question '${q.seedKey}' references missing topic '${q.categorySlug}::${q.topicSlug}'`,
      );
    }

    if (q.options.length < 2) {
      errors.push(`Question '${q.seedKey}' has fewer than 2 options`);
    }

    const prompt = JSON.stringify([
      q.questionText.trim(),
      q.codeSnippet,
      q.tableData,
    ]);
    if (prompts.has(prompt)) errors.push("Repeated prompt for " + q.seedKey);
    prompts.add(prompt);
    if (
      new Set(q.options.map((o) => o.text.trim())).size !== q.options.length
    ) {
      errors.push("Duplicate option text for " + q.seedKey);
    }
    const optIds = new Set<string>();
    for (const opt of q.options) {
      if (!opt.id.trim() || !opt.text.trim()) {
        errors.push(`Question '${q.seedKey}' contains empty option id/text`);
      }
      if (optIds.has(opt.id)) {
        errors.push(
          `Question '${q.seedKey}' has duplicate option id '${opt.id}'`,
        );
      }
      optIds.add(opt.id);
    }

    const matchCount = q.options.filter(
      (o) => o.id === q.correctOptionId,
    ).length;
    if (matchCount !== 1) {
      errors.push(
        `Question '${q.seedKey}' correctOptionId '${q.correctOptionId}' must match exactly 1 option (found ${matchCount})`,
      );
    }

    if (!q.explanation || q.explanation.trim().length < 10) {
      errors.push(
        `Question '${q.seedKey}' explanation is missing or too short`,
      );
    }
  }

  const testSlugs = new Set<string>();
  for (const t of dataset.tests) {
    if (testSlugs.has(t.slug)) {
      errors.push(`Duplicate test slug: ${t.slug}`);
    }
    testSlugs.add(t.slug);
    if (!categorySlugs.has(t.categorySlug)) {
      errors.push(
        `Test '${t.slug}' references unknown category '${t.categorySlug}'`,
      );
    }
    const topics = t.fixedTopicSlugs ?? [];
    const pool = dataset.questions.filter(
      (q) =>
        q.categorySlug === t.categorySlug &&
        (!topics.length || topics.includes(q.topicSlug)),
    );
    if (
      t.questionCount < 1 ||
      t.questionCount > pool.length ||
      new Set(topics).size !== topics.length ||
      (t.selectionMode === "fixed" && !topics.length)
    ) {
      errors.push("Invalid question pool for " + t.slug);
    }
    if (t.fixedTopicSlugs) {
      for (const ts of t.fixedTopicSlugs) {
        if (!topicCompositeKeys.has(t.categorySlug + "::" + ts)) {
          errors.push(`Test '${t.slug}' references unknown topic slug '${ts}'`);
        }
      }
    }
  }

  const articleSlugs = new Set<string>();
  for (const a of dataset.articles) {
    if (articleSlugs.has(a.slug)) {
      errors.push(`Duplicate article slug: ${a.slug}`);
    }
    articleSlugs.add(a.slug);
  }

  const discKeys = new Set<string>();
  for (const d of dataset.discussions) {
    if (discKeys.has(d.seedKey)) {
      errors.push(`Duplicate discussion seedKey: ${d.seedKey}`);
    }
    discKeys.add(d.seedKey);
    if (!questionSeedKeys.has(d.questionSeedKey)) {
      errors.push(
        `Discussion '${d.seedKey}' references unknown question '${d.questionSeedKey}'`,
      );
    }
    if (
      d.parentSeedKey &&
      !dataset.discussions.some(
        (p) =>
          p.seedKey === d.parentSeedKey &&
          !p.parentSeedKey &&
          p.questionSeedKey === d.questionSeedKey,
      )
    ) {
      errors.push(
        `Discussion '${d.seedKey}' references missing parent '${d.parentSeedKey}'`,
      );
    }
  }

  // Project target checks
  if (dataset.categories.length < 10)
    errors.push(
      `Target requires >=10 categories (found ${dataset.categories.length})`,
    );
  if (dataset.topics.length < 50)
    errors.push(`Target requires >=50 topics (found ${dataset.topics.length})`);
  if (dataset.questions.length < 500)
    errors.push(
      `Target requires >=500 questions (found ${dataset.questions.length})`,
    );
  if (dataset.tests.length < 20)
    errors.push(`Target requires >=20 tests (found ${dataset.tests.length})`);
  if (dataset.articles.length < 30)
    errors.push(
      `Target requires >=30 articles (found ${dataset.articles.length})`,
    );

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      categories: dataset.categories.length,
      topics: dataset.topics.length,
      questions: dataset.questions.length,
      tests: dataset.tests.length,
      articles: dataset.articles.length,
      discussions: dataset.discussions.length,
    },
  };
}
