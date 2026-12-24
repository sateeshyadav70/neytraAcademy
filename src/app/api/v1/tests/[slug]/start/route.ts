import { NextRequest } from "next/server";
import { startTestController } from "@/modules/test/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const params = await context.params;
  return startTestController(request, params);
}
