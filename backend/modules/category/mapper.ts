import type { CategoryDTO, CategoryDocument } from "./types";

export function mapCategoryToDTO(doc: CategoryDocument, topicCount?: number): CategoryDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    icon: doc.icon,
    displayOrder: doc.displayOrder,
    ...(typeof topicCount === "number" ? { topicCount } : {}),
  };
}
