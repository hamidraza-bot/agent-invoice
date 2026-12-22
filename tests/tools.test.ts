import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/lib/services";
import { agent, dueIn, human, reset } from "./helpers";

beforeEach(reset);
const run = (name: string, args: Record<string, unknown> = {}) => services.runMcpTool(agent, name as never, args);

describe("MCP tools — all 13", () => {
  it("list_customers returns 12 seeded + search filters", async () => {
    const all = await run("list_customers");
    expect(all.ok).toBe(true);
    expect((all.data as unknown[]).length).toBe(12);
    const found = await run("list_customers", { search: "ayesha" });
    expect((found.data as { name: string }[])[0].name).toContain("Ayesha");
  });
  it("get_customer + did-you-mean on miss", async () => {
    const ok = await run("get_customer", { customer_id: "cus_01" });
    expect(ok.ok).toBe(true);
    const miss = await run("get_customer", { customer_id: "Ayesha Khan" });
    expect(miss.ok).toBe(false);
    expect(miss.message).toContain("Did you mean");
    expect(miss.message).toContain("list_customers");
  });
  it("create_customer + duplicate email rejected", async () => {
    const c = await run("create_customer", { name: "New Co", email: "new@co.example" });
    expect(c.ok).toBe(true);
    const dup = await run("create_customer", { name: "Copy", email: "new@co.example" });
    expect(dup.ok).toBe(false);
    expect(dup.message).toContain("already exists");
  });
  it("create_invoice makes a draft with server-computed totals + numbering", async () => {
    const r = await run("create_invoice", {
      customer_id: "cus_01", due_date: dueIn(15),
      items: [{ description: "AI agent setup", quantity: 1, unit_price_minor: 10_000_000 }],
    });
    expect(r.ok).toBe(true);
    const data = r.data as { number: string; status: string; totalMinor: number; taxMinor: number };
    expect(data.status).toBe("draft");
    expect(data.number).toMatch(/^INV-\d{4}-0041$/);
    expect(data.taxMinor).toBe(1_700_000); // 17%
    expect(data.totalMinor).toBe(11_700_000);
    expect(r.message).toContain("NOT sent");
  });
  it("create_invoice unknown customer gives helpful error", async () => {
    const r = await run("create_invoice", { customer_id: "nope", due_date: dueIn(7), items: [{ description: "x", quantity: 1, unit_price_minor: 100 }] });
    expect(r.ok).toBe(false);
    expect(r.message).toContain("list_customers");
  });
  it("update_draft_invoice edits drafts, refuses sent", async () => {
    const draft = services.listInvoices(human, { status: "draft" }).invoices[0];
    const r = await run("update_draft_invoice", { invoice_id: draft.id, notes: "updated by agent" });
    expect(r.ok).toBe(true);
    const sent = services.listInvoices(human, { status: "sent" }).invoices[0];
    const bad = await run("update_draft_invoice", { invoice_id: sent.id, notes: "hack" });
    expect(bad.ok).toBe(false);
    expect(bad.message).toContain("Only draft");
  });
  it("get_invoice + list_invoices filters/pagination", async () => {
    const one = await run("get_invoice", { invoice_id: "inv_001" });
    expect(one.ok).toBe(true);
    const paid = await run("list_invoices", { status: "paid", page: 1, page_size: 5 });
    expect(paid.ok).toBe(true);
    expect((paid.data as { invoices: unknown[] }).invoices.length).toBeLessThanOrEqual(5);
    expect((paid.data as { total: number }).total).toBeGreaterThan(5);
  });
  it("find_overdue_invoices + get_dashboard_summary", async () => {
    const overdue = await run("find_overdue_invoices");
    expect(overdue.ok).toBe(true);
    expect((overdue.data as unknown[]).length).toBeGreaterThan(0);
    const summary = await run("get_dashboard_summary");
    expect(summary.ok).toBe(true);
    const s = summary.data as { revenueByMonth: unknown[]; statusCounts: Record<string, number> };
    expect(s.revenueByMonth.length).toBe(6);
    expect(Object.values(s.statusCounts).reduce((a, b) => a + b, 0)).toBe(40);
  });
  it("record_payment under threshold applies; partial updates outstanding", async () => {
    const sent = services.listInvoices(human, { status: "sent" }).invoices.find((i) => i.currency === "PKR")!;
    const r = await run("record_payment", { invoice_id: sent.id, amount_minor: 1_000_000, method: "bank_transfer" });
    expect(r.ok).toBe(true);
    const after = services.getInvoice(human, sent.id)!;
    expect(after.amountPaidMinor).toBe(sent.amountPaidMinor + 1_000_000);
  });
  it("request_send_invoice creates approval, does not send", async () => {
    const draft = services.listInvoices(human, { status: "draft" }).invoices.find((i) => i.customer?.emailVerified)!;
    const r = await run("request_send_invoice", { invoice_id: draft.id });
    expect(r.ok).toBe(true);
    expect(r.approvalId).toBeTruthy();
    expect(services.getInvoice(human, draft.id)!.status).toBe("draft");
  });
  it("request_void_invoice creates approval, never voids directly", async () => {
    const sent = services.listInvoices(human, { status: "sent" }).invoices[0];
    const r = await run("request_void_invoice", { invoice_id: sent.id, reason: "duplicate" });
    expect(r.ok).toBe(true);
    expect(services.getInvoice(human, sent.id)!.status).toBe("sent");
  });
  it("draft_payment_reminder EN/Urdu/Roman Urdu, text only", async () => {
    const overdue = services.listInvoices(human, { status: "overdue" }).invoices[0];
    for (const language of ["en", "ur", "roman_ur"]) {
      const r = await run("draft_payment_reminder", { invoice_id: overdue.id, language });
      expect(r.ok).toBe(true);
      expect((r.data as { text: string }).text).toContain(overdue.number);
      expect(r.message).toContain("nothing sent");
    }
    const ur = await run("draft_payment_reminder", { invoice_id: overdue.id, language: "ur" });
    expect((ur.data as { text: string }).text).toMatch(/[\u0600-\u06FF]/);
  });
  it("toolDefinitions lists exactly 13 with annotations", () => {
    const defs = services.toolDefinitions();
    expect(defs.length).toBe(13);
    expect(defs.find((d) => d.name === "request_void_invoice")!.destructive).toBe(true);
    expect(defs.find((d) => d.name === "list_customers")!.readOnly).toBe(true);
  });
});
