import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/lib/services";
import { agent, human, otherHuman, reset } from "./helpers";

beforeEach(reset);

describe("tenant isolation", () => {
  it("other org records invisible to demo org", () => {
    expect(services.getInvoice(human, "inv_other_1")).toBeNull();
    expect(services.getCustomer(human, "cus_other_1")).toBeNull();
    expect(services.listInvoices(human, {}).invoices.some((i) => i.id.startsWith("inv_other"))).toBe(false);
    expect(services.listCustomers(human).some((c) => c.id === "cus_other_1")).toBe(false);
  });
  it("demo records invisible to other org", () => {
    expect(services.getInvoice(otherHuman, "inv_001")).toBeNull();
    expect(services.listInvoices(otherHuman, {}).total).toBe(3);
    expect(services.dashboardSummary(otherHuman).statusCounts.sent).toBe(3);
  });
  it("cross-tenant tool calls read as not-found", async () => {
    const r = await services.runMcpTool(agent, "get_invoice", { invoice_id: "inv_other_1" });
    expect(r.ok).toBe(false);
    expect(r.message).toContain("not found");
    const pay = await services.runMcpTool(agent, "record_payment", { invoice_id: "inv_other_1", amount_minor: 100 });
    expect(pay.ok).toBe(false);
    const voidReq = await services.runMcpTool(agent, "request_void_invoice", { invoice_id: "inv_other_1" });
    expect(voidReq.ok).toBe(false);
  });
  it("cross-tenant mutations throw not-found", () => {
    expect(() => services.voidInvoice(human, "inv_other_1")).toThrow(/not found/);
    expect(() => services.recordPayment(human, "inv_other_1", 100)).toThrow(/not found/);
    expect(() => services.createInvoice(human, { customerId: "cus_other_1", dueDate: "2027-01-01", items: [{ description: "x", quantity: 1, unitPriceMinor: 1 }] })).toThrow(/not found/);
  });
  it("approvals/keys/policies/audit are org-scoped", () => {
    expect(services.listApprovals(otherHuman).length).toBe(0);
    expect(services.listApiKeys(otherHuman).length).toBe(0);
    expect(services.listPolicies(otherHuman).length).toBe(0);
    expect(services.verifyAuditChain(otherHuman).checked).toBe(0);
  });
  it("public token resolves only its own invoice", () => {
    const inv = services.listInvoices(human, {}).invoices[0];
    expect(services.getInvoiceByToken(inv.publicToken)!.id).toBe(inv.id);
    expect(services.getInvoiceByToken("pub_nonexistent")).toBeNull();
  });
});
