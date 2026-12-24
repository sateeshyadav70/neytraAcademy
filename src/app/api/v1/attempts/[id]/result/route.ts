import { NextRequest } from "next/server";
import { getAttemptResultController } from "@/modules/attempt/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return getAttemptResultController(request, params);
}
