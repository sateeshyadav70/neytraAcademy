import { NextRequest } from "next/server";
import { monitorController } from "@/modules/coding-assessment/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return monitorController(request, params, true);
}
