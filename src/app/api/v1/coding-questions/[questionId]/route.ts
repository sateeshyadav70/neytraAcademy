import { NextRequest } from "next/server";
import { deleteQuestionController, updateQuestionController } from "@/modules/coding-assessment/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function PUT(request: NextRequest, { params }: { params: Promise<{ questionId: string }> }) {
  return updateQuestionController(request, params);
}
export function DELETE(request: NextRequest, { params }: { params: Promise<{ questionId: string }> }) {
  return deleteQuestionController(request, params);
}
