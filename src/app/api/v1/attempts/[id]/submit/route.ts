import { NextRequest } from "next/server";
import { submitAttemptController } from "@/modules/attempt/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return submitAttemptController(request, params);
}
