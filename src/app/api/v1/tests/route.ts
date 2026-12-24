import { NextRequest } from "next/server";
import { listTestsController } from "@/modules/test/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return listTestsController(request);
}
