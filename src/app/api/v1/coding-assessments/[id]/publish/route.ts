import { NextRequest } from "next/server";
import { publishAssessmentController } from "@/modules/coding-assessment/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return publishAssessmentController(request, params);
}
