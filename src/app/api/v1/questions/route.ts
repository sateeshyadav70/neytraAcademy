import { NextRequest } from "next/server";
import { listQuestionsController } from "@/modules/question/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return listQuestionsController(request);
}
