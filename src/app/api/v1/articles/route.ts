import { NextRequest } from "next/server";
import { listArticlesController } from "@/modules/article/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return listArticlesController(request);
}
