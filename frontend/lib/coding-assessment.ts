import { failure, request } from "@/lib/api/client";

export const CODING_ADMIN_TOKEN_KEY = "neytra-coding-admin-session";

export type CodingLanguage =
  | "python"
  | "c"
  | "cpp"
  | "java"
  | "javascript"
  | "typescript"
  | "csharp"
  | "go"
  | "rust"
  | "php"
  | "ruby";
export const CODING_LANGUAGE_LABELS: Record<CodingLanguage, string> = {
  python: "Python 3",
  c: "C",
  cpp: "C++",
  java: "Java",
  javascript: "JavaScript",
  typescript: "TypeScript",
  csharp: "C#",
  go: "Go",
  rust: "Rust",
  php: "PHP",
  ruby: "Ruby",
};

export type AssessmentSummary = {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
  supportedLanguages: CodingLanguage[];
  questionCount: number;
  maxScore: number;
  status?: "draft" | "published" | "archived";
  createdAt: string;
  updatedAt: string;
};
export type TestCaseInput = { input: string; expectedOutput: string; isHidden: boolean; order?: number };
export type CodingQuestion = {
  id: string;
  title: string;
  statement: string;
  difficulty: "easy" | "medium" | "hard";
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  marks: number;
  order: number;
  starterCode: Partial<Record<CodingLanguage, string>>;
  testCases?: (TestCaseInput & { id: string })[];
  latestSubmission?: { language: CodingLanguage; sourceCode: string; status: string };
};
export type AssessmentDetail = AssessmentSummary & { questions: CodingQuestion[] };
export type CodingAttempt = {
  id: string;
  assessment: { id: string; title: string; durationSeconds: number; supportedLanguages: CodingLanguage[] };
  status: "in_progress" | "submitted" | "timed_out";
  startedAt: string;
  expiresAt: string;
  serverNow: string;
  score: number;
  maxScore: number;
  questions: CodingQuestion[];
};
export type RunResult = {
  status: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  timeMs?: number;
  memoryKb?: number;
};
export type SubmitResult = RunResult & {
  id: string;
  passedTestCases: number;
  totalTestCases: number;
  awardedMarks: number;
  maxMarks: number;
  executionTimeMs?: number;
};
export type MonitorRow = {
  id: string;
  studentLabel: string;
  status: string;
  startedAt: string;
  expiresAt: string;
  remainingSeconds: number;
  score: number;
  maxScore: number;
  suspiciousEvents: number;
  cameraStatus?: string;
};
export type ResultRow = MonitorRow & {
  questionsAttempted: number;
  testCasesPassed: number;
  testCasesTotal: number;
  executionErrors: number;
  submittedAt: string | null;
};
export type ProctoringEvent = {
  id: string;
  attemptId: string;
  studentLabel: string;
  eventType: string;
  severity: "info" | "warning" | "high";
  details: Record<string, string | number | boolean>;
  occurredAt: string;
};

export function adminHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

export async function codingRequest<T>(path: string, token?: string): Promise<T> {
  const result = await request<T>(path, {
    headers: token ? adminHeaders(token) : undefined,
  });
  return result.data;
}

export async function codingSend<T>(
  path: string,
  body: object,
  method = "POST",
  token?: string,
): Promise<T> {
  const result = await request<T>(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? adminHeaders(token) : {}),
    },
    body: JSON.stringify(body),
  });
  return result.data;
}

export async function downloadCodingCsv(path: string, token: string): Promise<void> {
  const response = await fetch("/api/v1/" + path, {
    headers: adminHeaders(token),
    cache: "no-store",
  });
  if (!response.ok) {
    let message = "Could not export assessment results";
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {}
    throw new Error(message);
  }
  const blob = await response.blob();
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = response.headers.get("content-disposition")?.match(/filename="([^"]+)/)?.[1] ?? "coding-assessment-results.csv";
  link.click();
  URL.revokeObjectURL(href);
}

export { failure };
