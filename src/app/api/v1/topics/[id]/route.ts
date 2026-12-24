import { NextRequest } from "next/server";
import { getTopicByIdController } from "@/modules/topic/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return getTopicByIdController(request, params);
}
