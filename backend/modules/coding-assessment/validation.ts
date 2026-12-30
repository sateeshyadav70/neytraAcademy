import { z } from "zod";
import { CODING_LANGUAGES } from "./types";

const id = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
const language = z.enum(CODING_LANGUAGES);

export const assessmentIdParams = z.object({ id });
export const questionIdParams = z.object({ questionId: id });
export const createAssessmentBody = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(5000).default(""),
  durationMinutes: z.number().int().min(1).max(360),
  supportedLanguages: z.array(language).min(1).max(CODING_LANGUAGES.length).refine(
    (values) => new Set(values).size === values.length,
    "Languages must be unique",
  ),
});
export const updateAssessmentBody = createAssessmentBody.partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field is required",
);

const testCaseInput = z.object({
  input: z.string().max(20000),
  expectedOutput: z.string().max(20000),
  isHidden: z.boolean().default(true),
});
export const createQuestionBody = z.object({
  title: z.string().trim().min(3).max(180),
  statement: z.string().trim().min(10).max(20000),
  difficulty: z.enum(["easy", "medium", "hard"]),
  inputFormat: z.string().max(5000).default(""),
  outputFormat: z.string().max(5000).default(""),
  constraints: z.string().max(5000).default(""),
  sampleInput: z.string().max(5000).default(""),
  sampleOutput: z.string().max(5000).default(""),
  marks: z.number().int().min(1).max(1000),
  starterCode: z.partialRecord(language, z.string().max(5000)).default({}),
  testCases: z.array(testCaseInput).min(1).max(30),
});
export const updateQuestionBody = createQuestionBody.partial().extend({
  testCases: z.array(testCaseInput).min(1).max(30).optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one field is required");

export const runCodeBody = z.object({
  attemptId: id,
  language,
  sourceCode: z.string().min(1).max(30000),
  stdin: z.string().max(10000).default(""),
});
export const submitCodeBody = z.object({
  attemptId: id,
  language,
  sourceCode: z.string().min(1).max(30000),
});

export const proctorEventBody = z.object({
  assessmentId: id,
  attemptId: id,
  eventType: z.enum([
    "visibility_hidden",
    "window_blur",
    "fullscreen_exit",
    "visibility_visible",
    "window_focus",
    "camera_connected",
    "camera_reconnected",
    "camera_disconnected",
    "camera_permission_denied",
    "camera_error",
    "face_missing",
    "multiple_faces",
    "copy",
    "paste",
    "context_menu",
  ]),
  severity: z.enum(["info", "warning", "high"]),
  details: z.record(
    z.string().max(40),
    z.union([z.string().max(300), z.number().finite(), z.boolean()]),
  ).default({}),
  occurredAt: z.string().datetime().optional(),
});

export const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
