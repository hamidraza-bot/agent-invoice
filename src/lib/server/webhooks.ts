import { createHmac } from "node:crypto";
import { getStore, uid, iso } from "@/lib/services/store";
import { log } from "./log";
/**
 * Outgoing webhooks, HMAC-SHA256 signed (X-AgentInvoice-Signature).
 * Demo/example endpoints are recorded as simulated, never actually called.
 */
export function emitWebhook(organizationId: string, event: string, data: Record<string, unknown>): void {
  const store = getStore();
  for (const ep of store.webhookEndpoints.filter((e) => e.organizationId === organizationId && e.events.includes(event))) {
    const delivery = {
      id: uid("whd"), organizationId, endpointId: ep.id, event,
      status: "simulated" as "simulated" | "delivered" | "failed",
      createdAt: iso(Date.now()), detail: "",
    };
    if (ep.url.includes("example.com")) {
      delivery.detail = "Demo endpoint — delivery simulated, not sent.";
      store.webhookDeliveries.unshift(delivery);
      continue;
    }
    const payload = JSON.stringify({ event, data, createdAt: delivery.createdAt });
    const secret = process.env.WEBHOOK_SIGNING_SECRET ?? "demo-signing-secret";
    const sig = createHmac("sha256", secret).update(payload).digest("hex");
    delivery.detail = "Delivery attempted.";
    store.webhookDeliveries.unshift(delivery);
    void fetch(ep.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-AgentInvoice-Signature": `sha256=${sig}`, "X-AgentInvoice-Event": event },
      body: payload,
    }).then((r) => { delivery.status = r.ok ? "delivered" : "failed"; delivery.detail = `HTTP ${r.status}`; })
      .catch((e) => { delivery.status = "failed"; delivery.detail = String(e); log("warn", "webhook_failed", { event }); });
  }
}
