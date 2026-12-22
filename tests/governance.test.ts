import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/lib/services";
import { getStore } from "@/lib/services/store";
import { agent, dueIn, human, reset } from "./helpers";

beforeEach(reset);
const run = (name: string, args: Record<string, unknown> = {}, ctx = agent) => services.runMcpTool(ctx, name as never, args);

describe("governance", () => {
  it("kill switch blocks agents, not humans", async () => {
    services.setKillSwitch(human, true);
    const r = await run("list_customers");
    expect(r.ok).toBe(false);
    expect(r.message).toContain("kill switch");
    expect(services.listCustomers(human).length).toBe(12);
    services.setKillSwitch(human, false);
    expect((await run("list_customers")).ok).toBe(true);
  });
  it("scopes enforced per tool", async () => {
    const readOnly = { ...agent, scopes: ["invoices:read" as const], apiKeyId: undefined };
    expect((await run("list_invoices", {}, readOnly)).ok).toBe(true);
    const write = await run("create_invoice", { customer_id: "cus_01", due_date: dueIn(7), items: [{ description: "x", quantity: 1, unit_price_minor: 100 }] }, readOnly);
    expect(write.ok).toBe(false);
    expect(write.message).toContain("invoices:write");
  });
  it("paused / revoked / expired keys blocked", async () => {
    services.setApiKeyPaused(human, "key_demo", true);
    expect((await run("list_customers")).message).toContain("paused");
    services.setApiKeyPaused(human, "key_demo", false);
    const key = getStore().apiKeys.find((k) => k.id === "key_demo")!;
    key.expiresAt = new Date(Date.now() - 1000).toISOString();
    expect((await run("list_customers")).message).toContain("expired");
    key.expiresAt = null;
    services.revokeApiKey(human, "key_demo");
    expect((await run("list_customers")).message).toContain("revoked");
  });
  it("daily budget enforced", async () => {
    const key = getStore().apiKeys.find((k) => k.id === "key_demo")!;
    key.actionsToday = key.dailyActionBudget;
    const r = await run("list_customers");
    expect(r.ok).toBe(false);
    expect(r.message).toContain("budget");
  });
  it("max actions/hour policy enforced", async () => {
    services.upsertPolicy(human, { id: "pol_max_hour", name: "Max 3/hour", enabled: true, kind: "max_agent_actions_per_hour", value: 3, currency: null, agentName: null });
    expect((await run("list_customers")).ok).toBe(true);
    expect((await run("list_customers")).ok).toBe(true);
    expect((await run("list_customers")).ok).toBe(true);
    const fourth = await run("list_customers");
    expect(fourth.ok).toBe(false);
    expect(fourth.message).toContain("Rate limit");
  });
  it("block unverified-email send policy", async () => {
    const unverified = services.listCustomers(human).find((c) => !c.emailVerified)!;
    const inv = services.createInvoice(human, { customerId: unverified.id, dueDate: dueIn(7), items: [{ description: "x", quantity: 1, unitPriceMinor: 100_000 }] });
    const r = await run("request_send_invoice", { invoice_id: inv.id });
    expect(r.ok).toBe(false);
    expect(r.message).toContain("unverified");
  });
  it("idempotency: retry with same key creates no duplicate", async () => {
    const args = { customer_id: "cus_01", due_date: dueIn(7), items: [{ description: "x", quantity: 1, unit_price_minor: 100_000 }], idempotency_key: "retry-key-0001" };
    const first = await run("create_invoice", args);
    const second = await run("create_invoice", args);
    expect(first.ok && second.ok).toBe(true);
    expect((first.data as { id: string }).id).toBe((second.data as { id: string }).id);
    expect(second.message).toContain("idempotent replay");
  });
  it("dry_run mutates nothing", async () => {
    const before = services.listInvoices(human, {}).total;
    const r = await run("create_invoice", { customer_id: "cus_01", due_date: dueIn(7), items: [{ description: "x", quantity: 1, unit_price_minor: 100_000 }], dry_run: true });
    expect(r.ok).toBe(true);
    expect(r.dryRun).toBe(true);
    expect(services.listInvoices(human, {}).total).toBe(before);
  });
  it("api key shown once, stored hashed, prefix only listed", () => {
    const { apiKey, rawKey } = services.createApiKey(human, { name: "Test agent", scopes: ["invoices:read"] });
    expect(rawKey).toMatch(/^ai_live_/);
    expect(JSON.stringify(apiKey)).not.toContain(rawKey);
    expect(JSON.stringify(services.listApiKeys(human))).not.toContain("keyHash");
    const stored = getStore().apiKeys.find((k) => k.id === apiKey.id)!;
    expect(stored.keyHash).not.toBe(rawKey);
    expect(stored.keyHash).toHaveLength(64);
  });
  it("hash-chained audit verifies; tampering detected", async () => {
    await run("list_customers");
    const ok = services.verifyAuditChain(human);
    expect(ok.ok).toBe(true);
    expect(ok.checked).toBeGreaterThan(40);
    const entry = getStore().audit[5];
    entry.metadata = { tampered: true };
    const bad = services.verifyAuditChain(human);
    expect(bad.ok).toBe(false);
    expect(bad.brokenAtId).toBe(entry.id);
  });
  it("credit note is negative + linked; duplicate is fresh draft", () => {
    const paid = services.listInvoices(human, { status: "paid" }).invoices[0];
    const credit = services.createCreditNote(human, paid.id);
    expect(credit.totalMinor).toBe(-paid.totalMinor);
    expect(credit.creditNoteForId).toBe(paid.id);
    const dup = services.duplicateInvoice(human, paid.id);
    expect(dup.status).toBe("draft");
    expect(dup.number).not.toBe(paid.number);
  });
  it("forecast + collections + NL search + intake + export", () => {
    const f = services.forecast(human);
    expect(f.next30.length).toBe(4);
    expect(f.method).toContain("Explainable");
    const c = services.collections(human);
    expect(c.length).toBeGreaterThan(0);
    expect(c[0].drafts.roman_ur).toContain("Invoice");
    const nl = services.parseNlSearch(human, "overdue invoices for Ayesha over 100k");
    expect(nl.explanation).toContain("status=overdue");
    expect(nl.results.every((i) => i.status === "overdue")).toBe(true);
    const intake = services.pasteIntake(human, "Bill to: Acme Traders\nEmail: billing@acme.example\nAI chatbot setup - PKR 150,000\nDue in 15 days");
    expect(intake.customerEmail).toBe("billing@acme.example");
    expect(intake.items[0].unitPriceMinor).toBe(15_000_000);
    expect(intake.mode).toBe("mock");
    expect(services.exportOrgData(human, "csv")).toContain("number,customer");
    expect(JSON.parse(services.exportOrgData(human, "json")).invoices.length).toBeGreaterThan(0);
  });
});
