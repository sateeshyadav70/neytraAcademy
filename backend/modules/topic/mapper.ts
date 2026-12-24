import type { TopicDTO, TopicDocument } from "./types";

export function mapTopicToDTO(
  doc: TopicDocument,
  meta?: {
    categorySlug?: string;
    categoryName?: string;
    questionCount?: number;
  }
): TopicDTO {
  return {
    id: doc._id.toString(),
    categoryId: doc.categoryId.toString(),
    ...(meta?.categorySlug ? { categorySlug: meta.categorySlug } : {}),
    ...(meta?.categoryName ? { categoryName: meta.categoryName } : {}),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    formulas: (doc.formulas ?? []).map((f) => ({
      label: f.label,
      expression: f.expression,
      ...(f.note ? { note: f.note } : {}),
    })),
    instructions: doc.instructions,
    displayOrder: doc.displayOrder,
    ...(typeof meta?.questionCount === "number" ? { questionCount: meta.questionCount } : {}),
  };
}
