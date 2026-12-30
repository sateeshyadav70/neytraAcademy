import { NextRequest } from "next/server";
import { z } from "zod";
import { executeCode } from "@/modules/coding-assessment/judge0";
import { enforceRateLimit, verifySameOrigin } from "@/lib/security";
import { getOrCreateRequestId, jsonError, jsonSuccess } from "@/lib/responses";
import { readJsonBody } from "@/lib/validation/body";
import { CODING_LANGUAGES } from "@/modules/coding-assessment/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  language: z.enum(CODING_LANGUAGES),
  sourceCode: z.string().min(1).max(30000),
  testCases: z.array(z.object({ input: z.string().max(10000), expectedOutput: z.string().max(1000) })).min(1).max(5),
});

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);
  try {
    verifySameOrigin(request);
    await enforceRateLimit(request, "coding:practice:run", { maxRequests: 30, windowSeconds: 60 });
    const input = bodySchema.parse(await readJsonBody(request, 64 * 1024));
    const results = await Promise.all(input.testCases.map(async (testCase) => {
      const result = await executeCode({ language: input.language, sourceCode: input.sourceCode, stdin: testCase.input });
      return { ...result, passed: result.status === "accepted" && result.stdout.trim() === testCase.expectedOutput.trim() };
    }));
    return jsonSuccess({ results, passed: results.filter((result) => result.passed).length, total: results.length }, "Practice tests executed", { requestId });
  } catch (error) {
    return jsonError(error, requestId, { route: "POST /api/v1/coding-practice/run" });
  }
}
