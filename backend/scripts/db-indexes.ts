import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

import { connectToDatabase, disconnectDatabase } from "@/lib/database/mongoose";
import { ArticleModel } from "@/modules/article/model";
import { TestAttemptModel } from "@/modules/attempt/model";
import { CategoryModel } from "@/modules/category/model";
import { DiscussionModel } from "@/modules/discussion/model";
import { QuestionModel } from "@/modules/question/model";
import { TestModel } from "@/modules/test/model";
import { TopicModel } from "@/modules/topic/model";

async function ensureIndexes() {
  await connectToDatabase();

  const models = [
    CategoryModel,
    TopicModel,
    QuestionModel,
    TestModel,
    TestAttemptModel,
    DiscussionModel,
    ArticleModel,
  ];

  const report: Record<string, string[]> = {};

  for (const model of models) {
    await model.createIndexes();
    const indexes = await model.collection.indexes();
    report[model.collection.name] = indexes.map((idx) => idx.name ?? "unnamed");
  }

  console.log(JSON.stringify({ status: "ok", indexes: report }, null, 2));
}

ensureIndexes()
  .catch((err) => {
    console.error("Index synchronization failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
