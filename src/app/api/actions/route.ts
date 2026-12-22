import { NextResponse } from "next/server";
import { z } from "zod";
import { CURRENCIES, MCP_TOOLS, SCOPES, lineItemSchema } from "@/lib/contracts";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { services } from "@/lib/services";
import * as core from "@/lib/services/core";
import { runTool } from "@/lib/mcp/tools";
import { createCheckoutUrl } from "@/lib/server/stripe";
import { captureError, log, requestId } from "@/lib/server/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const item = lineItemSchema.transform((i) => ({ description: i.description, quantity: i.quantity, unitPriceMinor: i.unit_price_minor }));
const invoiceInput = z.object({
  customerId: z.string().min(1), currency: z.enum(CURRENCIES).optional(),
  issueDate: z.string().optional(), dueDate: z.string().min(1),
  items: z.array(z.union([item, z.object({ description: z.string().min(1).max(300), quantity: z.number().positive(), unitPriceMinor: z.number().int().nonnegative() })])).min(1).max(50),
  discountMinor: z.number().int().nonnegative().optional(), taxRateBps: z.number().int().min(0).max(10000).optional(),
  notes: z.string().max(2000).optional(), recurring: z.enum(["none", "weekly", "monthly"]).optional(),
});
const idBody = z.object({ id: z.string().min(1) });

const ok = (data: unknown, message?: string) => NextResponse.json({ ok: true, data, ...(message ? { message } : {}) });
const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/** Dashboard action dispatcher. Human context; every payload Zod-validated. */
export async function POST(req: Request) {
  const rid = requestId();
  let body: Record<string, unknown>;
  try { body = (await req.json()) as Record<string, unknown>; }
  catch { return fail("Invalid JSON body."); }
  const action = String(body.action ?? "");
  const ctx = HUMAN_CTX;
  try {
    switch (action) {
      case "create_invoice": return ok(services.createInvoice(ctx, invoiceInput.parse(body)), "Draft invoice created.");
      case "update_invoice": {
        const { id, ...patch } = body as { id: string } & Record<string, unknown>;
        const parsed = invoiceInput.partial().parse(patch);
        return ok(services.updateDraftInvoice(ctx, idBody.parse({ id }).id, parsed), "Invoice updated.");
      }
      case "duplicate_invoice": return ok(services.duplicateInvoice(ctx, idBody.parse(body).id), "Invoice duplicated as draft.");
      case "credit_note": return ok(services.createCreditNote(ctx, idBody.parse(body).id), "Credit note created.");
      case "send_invoice": {
        const r = services.sendInvoice(ctx, idBody.parse(body).id);
        return ok(r, r.delivery === "simulated" ? "Invoice marked sent (email simulated — set RESEND_API_KEY to deliver)." : "Invoice sent.");
      }
      case "void_invoice": return ok(services.voidInvoice(ctx, idBody.parse(body).id), "Invoice voided.");
      case "mark_paid": return ok(services.markPaid(ctx, idBody.parse(body).id), "Invoice marked paid.");
      case "record_payment": {
        const p = z.object({ id: z.string().optional(), invoiceId: z.string().optional(), amountMinor: z.number().int().positive(), method: z.string().max(100).optional(), note: z.string().max(1000).optional() }).parse(body);
        const invoiceId = p.invoiceId ?? p.id;
        if (!invoiceId) return fail("invoiceId is required.");
        return ok(services.recordPayment(ctx, invoiceId, p.amountMinor, p.method, p.note), "Payment recorded.");
      }
      case "create_customer": {
        const p = z.object({ name: z.string().min(1).max(200), email: z.email(), company: z.string().max(200).optional(), country: z.string().max(100).optional(), notes: z.string().max(2000).optional() }).parse(body);
        return ok(services.createCustomer(ctx, p), "Customer created.");
      }
      case "decide_approval": {
        const p = z.object({ id: z.string().min(1), decision: z.enum(["approved", "rejected"]), reason: z.string().max(1000).optional(), edits: z.record(z.string(), z.unknown()).optional() }).parse(body);
        return ok(services.decideApproval(ctx, p.id, p.decision, { reason: p.reason, edits: p.edits }), `Approval ${p.decision}.`);
      }
      case "create_api_key": {
        const p = z.object({ name: z.string().min(1).max(100), scopes: z.array(z.enum(SCOPES)).min(1), dailyActionBudget: z.number().int().positive().max(10000).optional(), expiresAt: z.string().nullable().optional() }).parse(body);
        return ok(services.createApiKey(ctx, p), "API key created — copy it now, it is shown once.");
      }
      case "revoke_api_key": services.revokeApiKey(ctx, idBody.parse(body).id); return ok(null, "API key revoked.");
      case "pause_api_key": {
        const p = z.object({ id: z.string().min(1), paused: z.boolean().optional() }).parse(body);
        const current = services.listApiKeys(ctx).find((k) => k.id === p.id);
        services.setApiKeyPaused(ctx, p.id, p.paused ?? !(current?.paused ?? false));
        return ok(null, "API key pause state updated.");
      }
      case "kill_switch": {
        const p = z.object({ suspended: z.boolean() }).parse(body);
        return ok(services.setKillSwitch(ctx, p.suspended), p.suspended ? "All agents suspended." : "Agents resumed.");
      }
      case "upsert_policy": {
        const p = z.object({
          id: z.string().min(1), name: z.string().min(1).max(200), enabled: z.boolean(),
          kind: z.enum(["auto_approve_payment_under", "approval_required_above", "agent_never_void", "max_agent_actions_per_hour", "block_unverified_email_send", "late_fee_percent"]),
          value: z.number().min(0), currency: z.enum(CURRENCIES).nullable().optional(), agentName: z.string().nullable().optional(),
        }).parse(body);
        return ok(services.upsertPolicy(ctx, { ...p, currency: p.currency ?? null, agentName: p.agentName ?? null }), "Policy saved.");
      }
      case "update_org": {
        const p = z.object({
          name: z.string().min(1).max(200).optional(), currency: z.enum(CURRENCIES).optional(),
          taxRateBps: z.number().int().min(0).max(10000).optional(), invoicePrefix: z.string().max(10).optional(),
          logoUrl: z.string().nullable().optional(), accentColor: z.string().max(20).optional(),
          footerMessage: z.string().max(500).optional(), template: z.enum(["minimal", "classic", "bold"]).optional(),
          nextInvoiceSeq: z.number().int().min(1).max(999999).optional(),
        }).parse(body);
        return ok(services.updateOrganization(ctx, p), "Organization updated.");
      }
      case "test_connection": {
        const summary = services.dashboardSummary(ctx);
        return ok({ tools: services.toolDefinitions(), summary }, "Connection OK — MCP tools reachable.");
      }
      case "playground": {
        const p = z.object({ tool: z.enum(MCP_TOOLS), args: z.record(z.string(), z.unknown()).default({}) }).parse(body);
        // Playground runs as a sandbox agent so governance is exercised.
        const agentCtx = { ...ctx, actorType: "agent" as const, actorName: "Playground (sandbox agent)" };
        const result = await runTool(agentCtx, p.tool, p.args);
        return NextResponse.json({ ok: result.ok, data: result, message: result.message });
      }
      case "intake": {
        const p = z.object({ text: z.string().min(1).max(20000) }).parse(body);
        return ok(await core.pasteIntakeAsync(p.text), "Intake parsed — review before creating.");
      }
      case "nl_search": {
        const p = z.object({ query: z.string().min(1).max(500) }).parse(body);
        const r = services.parseNlSearch(ctx, p.query);
        return ok(r, r.explanation);
      }
      case "export": {
        const p = z.object({ format: z.enum(["json", "csv"]) }).parse(body);
        return ok({ format: p.format, content: services.exportOrgData(ctx, p.format) }, "Export ready.");
      }
      case "delete_account": return ok(core.deleteAccount(ctx), "Account deleted.");
      case "verify_audit": {
        const r = services.verifyAuditChain(ctx);
        return ok(r, r.ok ? `Audit chain verified (${r.checked} entries).` : `Audit chain BROKEN at ${r.brokenAtId}.`);
      }
      case "public_pay": {
        const p = z.object({ token: z.string().min(1) }).parse(body);
        const inv = services.getInvoiceByToken(p.token);
        if (!inv) return fail("Invoice not found.", 404);
        if (inv.status === "paid") return ok({ alreadyPaid: true }, "Invoice already paid.");
        const origin = new URL(req.url).origin;
        const checkout = await createCheckoutUrl({ invoiceId: inv.id, number: inv.number, amountMinor: inv.totalMinor - inv.amountPaidMinor, currency: inv.currency, origin });
        if (checkout.simulated) {
          // Clearly-labelled simulated payment: settle remaining balance in demo store.
          services.recordPayment(ctx, inv.id, inv.totalMinor - inv.amountPaidMinor, "Simulated payment (demo — no real money)", "Public invoice simulated pay button");
        }
        return ok({ url: checkout.url, simulated: checkout.simulated }, checkout.simulated ? "Simulated payment recorded (demo — no real money moved; set STRIPE_SECRET_KEY for Stripe test checkout)." : "Stripe checkout ready.");
      }
      case "request_reminder": {
        const p = z.object({ invoiceId: z.string().min(1), language: z.enum(["en", "ur", "roman_ur"]).default("en") }).parse(body);
        const inv = services.getInvoice(ctx, p.invoiceId);
        if (!inv) return fail("Invoice not found.", 404);
        const days = Math.max(0, (Date.now() - Date.parse(inv.dueDate)) / 86_400_000);
        const tone = days < 7 ? "friendly" : days < 30 ? "firm" : "final";
        const text = core.reminderDraft(inv, inv.customer?.name ?? "there", p.language, tone as never);
        const approval = core.requestApproval(ctx, "send_reminder", { invoiceId: inv.id, text, language: p.language },
          `Send ${p.language} reminder for ${inv.number}`);
        return ok({ approval, text }, "Reminder approval requested.");
      }
      default:
        return fail(`Unknown action "${action}".`, 404);
    }
  } catch (e) {
    if (e instanceof z.ZodError) return fail(`Validation failed: ${e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    if (e instanceof core.ServiceError) return fail(e.message, e.code === "not_found" ? 404 : 400);
    captureError(e, { rid, action });
    log("error", "action_failed", { rid, action });
    return fail("Internal error.", 500);
  }
}
