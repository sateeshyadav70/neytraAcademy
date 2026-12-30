import { NextRequest } from "next/server";
import { finishAssessmentController } from "@/modules/coding-assessment/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return finishAssessmentController(request, params);
}
