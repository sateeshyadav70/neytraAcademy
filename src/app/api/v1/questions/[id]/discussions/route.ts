import { NextRequest } from "next/server";
import {
  createDiscussionController,
  listDiscussionsController,
} from "@/modules/discussion/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return listDiscussionsController(request, params);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return createDiscussionController(request, params);
}
