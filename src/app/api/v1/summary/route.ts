import { NextResponse } from "next/server";
import { services } from "@/lib/services";
import { bearerActor, unauthorized } from "@/lib/server/api-auth";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const ctx = bearerActor(req); if (!ctx) return unauthorized(new URL(req.url).origin);
  return NextResponse.json({ ok: true, data: services.dashboardSummary(ctx) });
}
