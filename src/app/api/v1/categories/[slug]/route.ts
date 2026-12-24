import { NextRequest } from "next/server";
import { getCategoryBySlugController } from "@/modules/category/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const params = await context.params;
  return getCategoryBySlugController(request, params);
}
