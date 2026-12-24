import { NextRequest } from "next/server";
import { checkAnswerController } from "@/modules/question/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return checkAnswerController(request, params);
}
