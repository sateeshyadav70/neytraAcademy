import { NextRequest } from "next/server";
import { getTestBySlugController } from "@/modules/test/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const params = await context.params;
  return getTestBySlugController(request, params);
}
