import type { TestDTO, TestDocument } from "./types";

export function mapTestToDTO(
  doc: TestDocument,
  category?: { slug?: string; name?: string }
): TestDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    categoryId: doc.categoryId.toString(),
    ...(category?.slug ? { categorySlug: category.slug } : {}),
    ...(category?.name ? { categoryName: category.name } : {}),
    description: doc.description,
    selectionMode: doc.selectionMode,
    questionCount: doc.questionCount,
    durationSeconds: doc.durationSeconds,
    instructions: Array.isArray(doc.instructions) ? [...doc.instructions] : [],
    totalMarks: doc.totalMarks,
    marksPerQuestion: doc.marksPerQuestion,
    negativeMarking: doc.negativeMarking,
  };
}
