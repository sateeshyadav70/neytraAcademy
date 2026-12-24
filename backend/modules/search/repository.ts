import { escapeRegex } from "@/lib/utils";
import { CategoryModel } from "@/modules/category/model";
import { ArticleModel } from "@/modules/article/model";
import { TestModel } from "@/modules/test/model";
import { TopicModel } from "@/modules/topic/model";
import { QuestionModel } from "@/modules/question/model";
import type { SearchEntityType } from "./types";

export class SearchRepository {
  async search({
    query,
    type,
    page,
    limit,
  }: {
    query: string;
    type: SearchEntityType;
    page: number;
    limit: number;
  }) {
    const regex = new RegExp(escapeRegex(query), "i");
    const categoryFilter = { isActive: true, name: regex };
    const names = { isActive: true, $or: [{ name: regex }, { description: regex }] };
    const titles = [{ title: regex }, { description: regex }];
    const testsFilter = { isActive: true, $or: titles };
    const articlesFilter = { isPublished: true, $or: [...titles, { tags: regex }] };
    const questionsFilter = { isActive: true, $or: [{ questionText: regex }, { tags: regex }] };
    const want = (key: SearchEntityType) => type === "all" || type === key;
    const [categories, topics, tests, articles, questions] = await Promise.all([
      want("categories") ? CategoryModel.countDocuments(categoryFilter) : 0,
      want("topics") ? TopicModel.countDocuments(names) : 0,
      want("tests") ? TestModel.countDocuments(testsFilter) : 0,
      want("articles") ? ArticleModel.countDocuments(articlesFilter) : 0,
      want("questions") ? QuestionModel.countDocuments(questionsFilter) : 0,
    ]);
    const counts = { categories, topics, tests, articles, questions };
    // Treat the groups as a single ordered list. Read only the slices on this page.
    let skip = (page - 1) * limit,
      left = limit;
    function slice<T>(count: number, read: (offset: number, size: number) => Promise<T[]>) {
      const offset = Math.min(skip, count);
      const size = Math.min(count - offset, left);
      left -= size;
      skip -= offset;
      return size ? read(offset, size) : Promise.resolve<T[]>([]);
    }
    const [categoryRows, topicRows, testRows, articleRows, questionRows] = await Promise.all([
      slice(categories, (s, n) =>
        CategoryModel.find(categoryFilter)
          .select("_id slug name description")
          .sort({ displayOrder: 1, _id: 1 })
          .skip(s)
          .limit(n)
          .lean()
          .exec(),
      ),
      slice(topics, (s, n) =>
        TopicModel.find(names)
          .select("_id name description")
          .sort({ displayOrder: 1, _id: 1 })
          .skip(s)
          .limit(n)
          .lean()
          .exec(),
      ),
      slice(tests, (s, n) =>
        TestModel.find(testsFilter)
          .select("_id title description slug")
          .sort({ title: 1, _id: 1 })
          .skip(s)
          .limit(n)
          .lean()
          .exec(),
      ),
      slice(articles, (s, n) =>
        ArticleModel.find(articlesFilter)
          .select("_id title description slug type")
          .sort({ publishedAt: -1, _id: 1 })
          .skip(s)
          .limit(n)
          .lean()
          .exec(),
      ),
      slice(questions, (s, n) =>
        QuestionModel.find(questionsFilter)
          .select("_id topicId questionText difficulty")
          .sort({ _id: 1 })
          .skip(s)
          .limit(n)
          .lean()
          .exec(),
      ),
    ]);
    return {
      counts,
      categories: categoryRows,
      topics: topicRows,
      tests: testRows,
      articles: articleRows,
      questions: questionRows,
    };
  }
}
export const searchRepository = new SearchRepository();
