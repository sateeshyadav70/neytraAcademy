import { NextRequest } from "next/server";
import { listCategoriesController } from "@/modules/category/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return listCategoriesController(request);
}
