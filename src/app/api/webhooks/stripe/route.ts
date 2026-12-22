import { NextResponse } from "next/server";
import { getStore } from "@/lib/services/store";
import * as core from "@/lib/services/core";
import { verifyStripeSignature } from "@/lib/server/stripe";
import { log } from "@/lib/server/log";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
/**
 * Stripe webhook: HMAC signature verified when STRIPE_WEBHOOK_SECRET is set;
 * idempotent by event id. Without the secret it runs in labelled simulated
 * mode (accepts demo payloads, still idempotent).
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (secret && !verifyStripeSignature(raw, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ ok: false, message: "Invalid signature" }, { status: 400 });
  }
  let event: { id?: string; type?: string; data?: { object?: Record<string, unknown> } };
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ ok: false, message: "Invalid JSON" }, { status: 400 }); }
  const store = getStore();
  const eventId = event.id ?? `evt_sim_${Date.now()}`;
  if (store.processedStripeEvents.has(eventId)) {
    return NextResponse.json({ ok: true, duplicate: true, message: "Event already processed (idempotent)." });
  }
  store.processedStripeEvents.add(eventId);
  if (event.type === "checkout.session.completed") {
    const obj = event.data?.object ?? {};
    const invoiceId = String((obj.metadata as Record<string, unknown> | undefined)?.invoiceId ?? "");
    const amount = Number(obj.amount_total ?? 0);
    const inv = store.invoices.find(i => i.id === invoiceId);
    if (inv && amount > 0 && inv.status !== "paid") {
      core.recordPayment({ organizationId: inv.organizationId, actorType: "agent", actorName: "Stripe webhook", scopes: ["payments:write"] }, inv.id, amount, "stripe", `Stripe event ${eventId}`);
    }
  }
  log("info", "stripe_webhook", { eventId, type: event.type, simulated: !secret });
  return NextResponse.json({ ok: true, simulated: !secret });
}
