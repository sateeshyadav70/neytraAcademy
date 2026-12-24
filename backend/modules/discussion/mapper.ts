import type { DiscussionDTO, DiscussionDocument } from "./types";

/** Never leaks anonymousSessionId or moderation internals. */
export function mapDiscussionToDTO(doc: DiscussionDocument): DiscussionDTO {
  return {
    id: doc._id.toString(),
    questionId: doc.questionId.toString(),
    displayName: doc.displayName,
    message: doc.message,
    parentId: doc.parentId ? doc.parentId.toString() : null,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
  };
}

export function buildDiscussionTree(items: DiscussionDTO[]): DiscussionDTO[] {
  const byId = new Map<string, DiscussionDTO>();
  const roots: DiscussionDTO[] = [];

  for (const item of items) {
    byId.set(item.id, { ...item, replies: [] });
  }

  for (const item of byId.values()) {
    if (item.parentId && byId.has(item.parentId)) {
      byId.get(item.parentId)!.replies!.push(item);
    } else {
      roots.push(item);
    }
  }

  return roots;
}
