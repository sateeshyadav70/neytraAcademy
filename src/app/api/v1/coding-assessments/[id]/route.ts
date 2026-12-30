import { NextRequest } from "next/server";
import { archiveAssessmentController, assessmentController, updateAssessmentController } from "@/modules/coding-assessment/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export function GET(request: NextRequest, { params }: Context) {
  return assessmentController(request, params);
}
export function PUT(request: NextRequest, { params }: Context) {
  return updateAssessmentController(request, params);
}
export function DELETE(request: NextRequest, { params }: Context) {
  return archiveAssessmentController(request, params);
}
