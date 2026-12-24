import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

import { connectToDatabase, disconnectDatabase } from "@/lib/database/mongoose";
import { buildSeedDataset } from "./build-dataset";
import { ArticleModel } from "@/modules/article/model";
import { CategoryModel } from "@/modules/category/model";
import { DiscussionModel } from "@/modules/discussion/model";
import { QuestionModel } from "@/modules/question/model";
import { TestModel } from "@/modules/test/model";
import { TopicModel } from "@/modules/topic/model";

async function verifyDatabase() {
  await connectToDatabase();

  const [categories, topics, questions, tests, articles, discussions] =
    await Promise.all([
      CategoryModel.find({}).select("_id slug").lean().exec(),
      TopicModel.find({}).select("_id categoryId slug isActive").lean().exec(),
      QuestionModel.find({})
        .select(
          "_id topicId options correctOptionId seedKey explanation isActive questionText tableData codeSnippet",
        )
        .lean()
        .exec(),
      TestModel.find({})
        .select(
          "_id categoryId questionIds selectionMode slug questionCount selectionRules totalMarks marksPerQuestion",
        )
        .lean()
        .exec(),
      ArticleModel.find({}).select("slug").lean().exec(),
      DiscussionModel.find({})
        .select("questionId parentId anonymousSessionId")
        .lean()
        .exec(),
    ]);

  const catIds = new Set(categories.map((c) => c._id.toString()));
  const topicIds = new Set(topics.map((t) => t._id.toString()));
  const qIds = new Set(questions.map((q) => q._id.toString()));

  const errors: string[] = [];

  const seed = buildSeedDataset();
  function check(label: string, keys: string[], expected: string[]) {
    const found = new Set(keys);
    if (found.size !== keys.length) errors.push("Duplicate " + label);
    for (const key of expected)
      if (!found.has(key)) errors.push("Missing " + label + " " + key);
  }
  const cats = new Map(categories.map((c) => [String(c._id), c.slug]));
  const byTopic = new Map(topics.map((t) => [String(t._id), t]));
  const byQuestion = new Map(questions.map((q) => [String(q._id), q]));
  check(
    "category",
    categories.map((c) => c.slug),
    seed.categories.map((c) => c.slug),
  );
  check(
    "topic",
    topics.map((t) => cats.get(String(t.categoryId)) + "::" + t.slug),
    seed.topics.map((t) => t.categorySlug + "::" + t.slug),
  );
  check(
    "question",
    questions.map((q) => q.seedKey),
    seed.questions.map((q) => q.seedKey),
  );
  check(
    "prompt",
    questions.map((q) =>
      JSON.stringify([q.questionText.trim(), q.codeSnippet, q.tableData]),
    ),
    [],
  );
  check(
    "test",
    tests.map((t) => t.slug),
    seed.tests.map((t) => t.slug),
  );
  check(
    "article",
    articles.map((a) => a.slug),
    seed.articles.map((a) => a.slug),
  );
  check(
    "discussion",
    discussions
      .filter((d) => d.anonymousSessionId.startsWith("seed:"))
      .map((d) => d.anonymousSessionId),
    seed.discussions.map((d) => "seed:" + d.seedKey),
  );
  const parents = new Map(
    discussions.map((d) => [String(d._id), String(d.questionId)]),
  );
  for (const d of discussions) {
    if (
      !qIds.has(String(d.questionId)) ||
      (d.parentId && parents.get(String(d.parentId)) !== String(d.questionId))
    ) {
      errors.push("Broken discussion reference " + d._id);
    }
  }

  for (const t of topics) {
    if (!catIds.has(t.categoryId.toString())) {
      errors.push(`Orphan topic '${t.slug}' has missing categoryId`);
    }
  }

  for (const q of questions) {
    if (!topicIds.has(q.topicId.toString())) {
      errors.push(`Orphan question '${q._id}' has missing topicId`);
    }
    const matches = (q.options ?? []).filter(
      (o) => o.id === q.correctOptionId,
    ).length;
    if (
      !q.explanation ||
      q.explanation.trim().length < 10 ||
      q.options.length < 2 ||
      new Set(q.options.map((o) => o.text.trim())).size !== q.options.length ||
      new Set(q.options.map((o) => o.id)).size !== q.options.length
    ) {
      errors.push("Invalid options or explanation " + q.seedKey);
    }
    if (matches !== 1) {
      errors.push(`Question '${q._id}' has invalid correctOptionId`);
    }
  }

  for (const test of tests) {
    if (!catIds.has(test.categoryId.toString())) {
      errors.push(`Test '${test.slug}' has missing categoryId`);
    }
    const eligible = (id: string) => {
      const topic = byTopic.get(id);
      return (
        topic?.isActive && String(topic.categoryId) === String(test.categoryId)
      );
    };
    if (
      Math.round(test.questionCount * test.marksPerQuestion * 100) / 100 !==
      test.totalMarks
    )
      errors.push("Marks " + test.slug);
    if (test.selectionMode === "fixed") {
      const ids = test.questionIds.map(String);
      if (
        ids.length !== test.questionCount ||
        new Set(ids).size !== ids.length ||
        ids.some((id) => {
          const q = byQuestion.get(id);
          return !q?.isActive || !eligible(String(q.topicId));
        })
      )
        errors.push("Invalid fixed test " + test.slug);
    } else {
      const ids = test.selectionRules?.topicIds?.map(String) ?? [];
      const pool = questions.filter(
        (q) =>
          q.isActive &&
          eligible(String(q.topicId)) &&
          (!ids.length || ids.includes(String(q.topicId))),
      );
      if (
        ids.some((id) => !eligible(id)) ||
        pool.length < test.questionCount ||
        test.selectionRules?.questionCount !== test.questionCount
      )
        errors.push("Invalid random test " + test.slug);
    }
  }

  const summary = {
    valid: errors.length === 0,
    counts: {
      categories: categories.length,
      topics: topics.length,
      questions: questions.length,
      tests: tests.length,
      articles: articles.length,
      discussions: discussions.length,
    },
    errorCount: errors.length,
    errors: errors.slice(0, 20),
  };

  console.log(JSON.stringify(summary, null, 2));

  if (!summary.valid) {
    process.exitCode = 1;
  }
}

verifyDatabase()
  .catch((err) => {
    console.error("Seed verification failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
