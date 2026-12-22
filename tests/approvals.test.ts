import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/lib/services";
import { getStore } from "@/lib/services/store";
import { agent, human, reset } from "./helpers";

beforeEach(reset);

describe("approvals engine", () => {
  it("seeded approvals exist; approving send actually sends", () => {
    const pending = services.listApprovals(human, "pending");
    expect(pending.length).toBe(2);
    const send = pending.find((a) => a.action === "send_invoice")!;
    const decided = services.decideApproval(human, send.id, "approved");
    expect(decided.status).toBe("approved");
    const inv = services.getInvoice(human, String(send.payload.invoiceId))!;
    expect(["sent", "overdue"]).toContain(inv.status);
    expect(inv.sentAt).toBeTruthy();
  });
  it("rejection stores reason and executes nothing", async () => {
    const sent = services.listInvoices(human, { status: "sent" }).invoices[0];
    const r = await services.runMcpTool(agent, "request_void_invoice", { invoice_id: sent.id });
    const decided = services.decideApproval(human, r.approvalId!, "rejected", { reason: "Customer already paid offline" });
    expect(decided.status).toBe("rejected");
    expect(decided.rejectionReason).toBe("Customer already paid offline");
    expect(services.getInvoice(human, sent.id)!.status).toBe("sent");
  });
  it("approve-with-edits applies payload edits (payment amount)", async () => {
    const overdue = services.listInvoices(human, { status: "overdue" }).invoices.find((i) => i.currency === "PKR")!;
    const r = await services.runMcpTool(agent, "record_payment", { invoice_id: overdue.id, amount_minor: overdue.totalMinor });
    expect(r.approvalId).toBeTruthy(); // above auto-approve threshold
    const editedAmount = 2_000_000;
    services.decideApproval(human, r.approvalId!, "approved", { edits: { amountMinor: editedAmount } });
    const after = services.getInvoice(human, overdue.id)!;
    expect(after.amountPaidMinor).toBe(overdue.amountPaidMinor + editedAmount);
  });
  it("expired approvals cannot be decided", () => {
    const pending = services.listApprovals(human, "pending")[0];
    const rec = getStore().approvals.find((a) => a.id === pending.id)!;
    rec.expiresAt = new Date(Date.now() - 1000).toISOString();
    expect(() => services.decideApproval(human, pending.id, "approved")).toThrow(/expired/);
    expect(services.listApprovals(human, "expired").length).toBeGreaterThan(0);
  });
  it("double-decide is refused", () => {
    const pending = services.listApprovals(human, "pending")[0];
    services.decideApproval(human, pending.id, "rejected", { reason: "no" });
    expect(() => services.decideApproval(human, pending.id, "approved")).toThrow(/already rejected/);
  });
  it("large payment via tool routes to approval, small applies", async () => {
    const overdue = services.listInvoices(human, { status: "overdue" }).invoices.find((i) => i.currency === "PKR" && i.totalMinor > 5_000_000)!;
    const big = await services.runMcpTool(agent, "record_payment", { invoice_id: overdue.id, amount_minor: 6_000_000 });
    expect(big.approvalId).toBeTruthy();
    expect(services.getInvoice(human, overdue.id)!.amountPaidMinor).toBe(overdue.amountPaidMinor);
    const small = await services.runMcpTool(agent, "record_payment", { invoice_id: overdue.id, amount_minor: 1_000_000 });
    expect(small.ok).toBe(true);
    expect(small.approvalId).toBeUndefined();
  });
});
