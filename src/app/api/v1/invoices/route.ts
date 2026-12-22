import { NextResponse } from "next/server";
import { z } from "zod";
import { CURRENCIES } from "@/lib/contracts";
import { services } from "@/lib/services";
import { ServiceError } from "@/lib/services/core";
import { bearerActor, unauthorized } from "@/lib/server/api-auth";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const ctx = bearerActor(req); if (!ctx) return unauthorized(new URL(req.url).origin);
  if (!ctx.scopes.includes("invoices:read")) return NextResponse.json({ ok: false, message: "Missing scope invoices:read" }, { status: 403 });
  const q = new URL(req.url).searchParams;
  const { invoices, total } = services.listInvoices(ctx, {
    status: (q.get("status") as never) ?? undefined, customerId: q.get("customer_id") ?? undefined,
    search: q.get("search") ?? undefined, overdueOnly: q.get("overdue") === "true",
    page: Number(q.get("page") ?? 1), pageSize: Math.min(100, Number(q.get("page_size") ?? 25)),
  });
  return NextResponse.json({ ok: true, data: invoices, total, page: Number(q.get("page") ?? 1) });
}
export async function POST(req: Request) {
  const ctx = bearerActor(req); if (!ctx) return unauthorized(new URL(req.url).origin);
  if (!ctx.scopes.includes("invoices:write")) return NextResponse.json({ ok: false, message: "Missing scope invoices:write" }, { status: 403 });
  try {
    const body = z.object({
      customerId: z.string().min(1), currency: z.enum(CURRENCIES).optional(), dueDate: z.string().min(1),
      items: z.array(z.object({ description: z.string().min(1).max(300), quantity: z.number().positive(), unitPriceMinor: z.number().int().nonnegative() })).min(1).max(50),
      discountMinor: z.number().int().nonnegative().optional(), notes: z.string().max(2000).optional(),
    }).parse(await req.json());
    return NextResponse.json({ ok: true, data: services.createInvoice(ctx, body) }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ ok: false, message: e.issues.map(i => i.message).join("; ") }, { status: 400 });
    if (e instanceof ServiceError) return NextResponse.json({ ok: false, message: e.message }, { status: 400 });
    return NextResponse.json({ ok: false, message: "Internal error" }, { status: 500 });
  }
}
