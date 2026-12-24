import { notFound, redirect } from "next/navigation";
import { found } from "@/lib/api/catalog";
import { topicService } from "@/modules/topic/service";
import { questionService } from "@/modules/question/service";
import { pageNumber, single, paged, topicPath, type Query } from "@/lib/utilities/routes";
import { objectIdSchema } from "@/lib/validation";
import { DIFFICULTY_LEVELS } from "@/lib/constants";

export default async function TopicRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Query;
}) {
  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) notFound();
  const topic = await found(topicService.getTopicById(id));
  if (!topic.categorySlug) notFound();
  const query = await searchParams;
  const question = single(query.question);
  if (question) {
    if (!objectIdSchema.safeParse(question).success) notFound();
    const page = await found(questionService.pageForQuestion(id, question));
    redirect(paged(topicPath(topic), page) + "#q-" + question);
  }
  const difficulty = DIFFICULTY_LEVELS.find((d) => d === query.difficulty);
  redirect(
    paged(
      topicPath(topic) + (difficulty ? "?difficulty=" + difficulty : ""),
      pageNumber(query.page),
    ),
  );
}
