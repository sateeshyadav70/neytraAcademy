import { NextRequest } from "next/server";
import { proctorEventsController } from "@/modules/coding-assessment/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: NextRequest, { params }: { params: Promise<{ assessmentId: string }> }) {
  return proctorEventsController(request, params);
}
