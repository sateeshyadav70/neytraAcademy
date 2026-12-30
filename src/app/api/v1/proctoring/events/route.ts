import { NextRequest } from "next/server";
import { proctorEventController } from "@/modules/coding-assessment/controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return proctorEventController(request);
}
