import { NextResponse } from "next/server";
import { z } from "zod";
import { services } from "@/lib/services";
import { ServiceError } from "@/lib/services/core";
import { bearerActor, unauthorized } from "@/lib/server/api-auth";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const ctx = bearerActor(req); if (!ctx) return unauthorized(new URL(req.url).origin);
  if (!ctx.scopes.includes("customers:read")) return NextResponse.json({ ok: false, message: "Missing scope customers:read" }, { status: 403 });
  return NextResponse.json({ ok: true, data: services.listCustomers(ctx, new URL(req.url).searchParams.get("search") ?? undefined) });
}
export async function POST(req: Request) {
  const ctx = bearerActor(req); if (!ctx) return unauthorized(new URL(req.url).origin);
  if (!ctx.scopes.includes("customers:write")) return NextResponse.json({ ok: false, message: "Missing scope customers:write" }, { status: 403 });
  try {
    const body = z.object({ name: z.string().min(1).max(200), email: z.email(), company: z.string().optional(), country: z.string().optional(), notes: z.string().max(2000).optional() }).parse(await req.json());
    return NextResponse.json({ ok: true, data: services.createCustomer(ctx, body) }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ ok: false, message: e.issues.map(i => i.message).join("; ") }, { status: 400 });
    if (e instanceof ServiceError) return NextResponse.json({ ok: false, message: e.message }, { status: 400 });
    return NextResponse.json({ ok: false, message: "Internal error" }, { status: 500 });
  }
}
