import { NextRequest } from "next/server";
import { searchController } from "@/modules/search/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return searchController(request);
}
