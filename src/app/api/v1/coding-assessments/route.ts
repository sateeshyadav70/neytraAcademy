import { NextRequest } from "next/server";
import { createAssessmentController, listAssessmentsController } from "@/modules/coding-assessment/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return listAssessmentsController(request);
}
export function POST(request: NextRequest) {
  return createAssessmentController(request);
}
