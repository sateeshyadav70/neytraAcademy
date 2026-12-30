import { getEnv } from "@/config/env";
import { ServiceUnavailableError } from "@/lib/errors";
import type { CodingLanguage, SubmissionStatus } from "./types";

type JudgeLanguage = { id: number; name: string };
type JudgeStatus = { id: number; description: string };
export type JudgeResult = {
  status: SubmissionStatus;
  stdout: string;
  stderr: string;
  compileOutput: string;
  timeMs?: number;
  memoryKb?: number;
};
type JudgeSubmission = {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  time?: string | null;
  memory?: number | null;
  status?: JudgeStatus;
};

const patterns: Record<CodingLanguage, RegExp> = {
  python: /^Python\s*\(3/i,
  c: /^C\s*\(/i,
  cpp: /^C\+\+\s*\(/i,
  java: /^Java\s*\(/i,
  javascript: /^JavaScript\s*\(/i,
  typescript: /^TypeScript\s*\(/i,
  csharp: /^C#\s*\(/i,
  go: /^Go\s*\(/i,
  rust: /^Rust\s*\(/i,
  php: /^PHP\s*\(/i,
  ruby: /^Ruby\s*\(/i,
};

let languageCache: { expiresAt: number; entries: JudgeLanguage[] } | undefined;
const OUTPUT_LIMIT = 64_000;
const text = (value: string | null | undefined) => (value ?? "").slice(0, OUTPUT_LIMIT);

function config() {
  const env = getEnv();
  if (!env.JUDGE0_BASE_URL) {
    throw new ServiceUnavailableError("Code execution is not configured. Set JUDGE0_BASE_URL.");
  }
  return env;
}

function headers(): HeadersInit {
  const env = getEnv();
  return {
    "content-type": "application/json",
    ...(env.JUDGE0_AUTH_TOKEN ? { "X-Auth-Token": env.JUDGE0_AUTH_TOKEN } : {}),
  };
}

async function fetchWithTimeout(url: URL, init: RequestInit, timeoutMs = 12_000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } catch {
    throw new ServiceUnavailableError("Judge0 could not be reached");
  } finally {
    clearTimeout(timeout);
  }
}

async function languages(): Promise<JudgeLanguage[]> {
  const env = config();
  if (languageCache && languageCache.expiresAt > Date.now()) return languageCache.entries;
  const url = new URL("/languages/all", env.JUDGE0_BASE_URL);
  const response = await fetchWithTimeout(url, { headers: headers() });
  if (!response.ok) throw new ServiceUnavailableError("Judge0 language list is unavailable");
  const entries = (await response.json()) as JudgeLanguage[];
  languageCache = { entries, expiresAt: Date.now() + 10 * 60_000 };
  return entries;
}

async function languageId(language: CodingLanguage): Promise<number> {
  const entries = await languages();
  const match = entries.find((entry) => patterns[language].test(entry.name));
  if (!match) throw new ServiceUnavailableError(`Judge0 does not provide ${language}`);
  return match.id;
}

function mapStatus(id: number | undefined): SubmissionStatus {
  if (id === 3) return "accepted";
  if (id === 4) return "wrong_answer";
  if (id === 5) return "time_limit";
  if (id === 6) return "compile_error";
  if (id && id >= 7 && id <= 12) return "runtime_error";
  return "system_error";
}

async function readSubmission(url: URL): Promise<JudgeSubmission> {
  const response = await fetchWithTimeout(url, { headers: headers() });
  if (!response.ok) throw new ServiceUnavailableError("Judge0 did not return an execution result");
  return (await response.json()) as JudgeSubmission;
}

export async function executeCode(input: {
  language: CodingLanguage;
  sourceCode: string;
  stdin: string;
}): Promise<JudgeResult> {
  const env = config();
  const id = await languageId(input.language);
  const url = new URL("/submissions", env.JUDGE0_BASE_URL);
  url.searchParams.set("base64_encoded", "false");
  url.searchParams.set("wait", "true");
  const response = await fetchWithTimeout(
    url,
    {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        language_id: id,
        source_code: input.sourceCode,
        stdin: input.stdin,
        cpu_time_limit: env.JUDGE0_CPU_TIME_SECONDS,
        wall_time_limit: env.JUDGE0_WALL_TIME_SECONDS,
        memory_limit: env.JUDGE0_MEMORY_KB,
        max_file_size: 1024,
      }),
    },
    Math.max(12_000, env.JUDGE0_WALL_TIME_SECONDS * 2000),
  );
  if (!response.ok) {
    const reason = response.status === 429 ? "Judge0 is busy; try again shortly" : "Judge0 rejected the execution request";
    throw new ServiceUnavailableError(reason);
  }
  let result = (await response.json()) as JudgeSubmission;
  if (result.token && (result.status?.id === 1 || result.status?.id === 2)) {
    const resultUrl = new URL(`/submissions/${encodeURIComponent(result.token)}`, env.JUDGE0_BASE_URL);
    resultUrl.searchParams.set("base64_encoded", "false");
    resultUrl.searchParams.set("fields", "stdout,stderr,compile_output,time,memory,status");
    const until = Date.now() + 15_000;
    while (Date.now() < until && (result.status?.id === 1 || result.status?.id === 2)) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      result = await readSubmission(resultUrl);
    }
  }
  return {
    status: mapStatus(result.status?.id),
    stdout: text(result.stdout),
    stderr: text(result.stderr),
    compileOutput: text(result.compile_output),
    ...(result.time ? { timeMs: Math.round(Number(result.time) * 1000) } : {}),
    ...(typeof result.memory === "number" ? { memoryKb: result.memory } : {}),
  };
}
