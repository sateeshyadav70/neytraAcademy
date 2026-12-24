import type { PublicQuestionDTO, QuestionDocument } from "./types";

/**
 * Strictly maps a Question document to a public practice DTO.
 * Never includes `correctOptionId`, `explanation`, or `seedKey`.
 */
export function mapQuestionToPublicDTO(doc: QuestionDocument): PublicQuestionDTO {
  return {
    id: doc._id.toString(),
    topicId: doc.topicId.toString(),
    questionText: doc.questionText,
    questionType: doc.questionType,
    options: doc.options.map((opt) => ({
      id: opt.id,
      text: opt.text,
    })),
    difficulty: doc.difficulty,
    tags: Array.isArray(doc.tags) ? [...doc.tags] : [],
    ...(doc.codeSnippet
      ? {
          codeSnippet: {
            language: doc.codeSnippet.language,
            code: doc.codeSnippet.code,
          },
        }
      : {}),
    ...(doc.tableData
      ? {
          tableData: {
            ...(doc.tableData.caption ? { caption: doc.tableData.caption } : {}),
            headers: [...doc.tableData.headers],
            rows: doc.tableData.rows.map((r) => [...r]),
          },
        }
      : {}),
  };
}
