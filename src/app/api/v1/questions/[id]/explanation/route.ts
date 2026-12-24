import { NextRequest } from "next/server";
import { getQuestionExplanationController } from "@/modules/question/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return getQuestionExplanationController(request, params);
}
