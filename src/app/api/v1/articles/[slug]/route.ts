import { NextRequest } from "next/server";
import { getArticleBySlugController } from "@/modules/article/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const params = await context.params;
  return getArticleBySlugController(request, params);
}
