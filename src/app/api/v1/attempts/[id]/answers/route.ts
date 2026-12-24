import { NextRequest } from "next/server";
import { updateAttemptAnswerController } from "@/modules/attempt/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return updateAttemptAnswerController(request, params);
}
