import { NextRequest } from "next/server";
import { listTopicsController } from "@/modules/topic/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return listTopicsController(request);
}
