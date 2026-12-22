/**
 * Core service implementations (everything except MCP tool execution, which
 * lives in src/lib/mcp/tools.ts and calls into here). Tenant isolation: every
 * query filters by ctx.organizationId; a cross-tenant id reads as not-found.
 */
import { randomBytes } from "node:crypto";
import type {
  ActorContext, ApiKey, Approval, Currency, Customer, DashboardSummary, Invoice,
  InvoiceStatus, Organization, Payment, Policy, Scope,
} from "@/lib/contracts";
import { CURRENCIES, formatMoney, invoiceTotals } from "@/lib/contracts";
import type {
  AgentUsage, CreateInvoiceInput, CustomerWithStats, ForecastPoint, IntakeResult,
  InvoiceWithItems, ListInvoicesFilter,
} from "@/lib/contracts/services";
import { DAY, appendAudit, dateOnly, getStore, iso, sha256, uid, type Store } from "./store";
import { sendEmail } from "@/lib/server/email";
import { emitWebhook } from "@/lib/server/webhooks";
import { notifyApprovalRequested } from "@/lib/server/notify";
import { llmConfigured, llmJson } from "@/lib/server/llm";
import { log } from "@/lib/server/log";

export class ServiceError extends Error { constructor(message: string, public code = "error") { super(message); } }
const notFound = (what: string) => new ServiceError(`${what} not found.`, "not_found");

export function refreshOverdue(store: Store): void {
  const today = dateOnly(Date.now());
  for (const inv of store.invoices) if (inv.status === "sent" && inv.dueDate < today) inv.status = "overdue";
}
function orgOf(store: Store, orgId: string): Organization {
  const org = store.organizations.find((o) => o.id === orgId);
  if (!org) throw notFound("Organization");
  return org;
}
function withItems(store: Store, inv: Invoice): InvoiceWithItems {
  return {
    ...inv,
    items: store.items.filter((i) => i.invoiceId === inv.id),
    customer: store.customers.find((c) => c.id === inv.customerId && c.organizationId === inv.organizationId) ?? null,
  };
}
function findInvoice(store: Store, ctx: ActorContext, id: string): Invoice {
  refreshOverdue(store);
  const inv = store.invoices.find((i) => i.id === id && i.organizationId === ctx.organizationId);
  if (!inv) throw notFound("Invoice");
  return inv;
}
function audit(ctx: ActorContext, action: string, entity: string, entityId: string, metadata: Record<string, unknown> = {}): void {
  appendAudit(getStore(), { organizationId: ctx.organizationId, actorType: ctx.actorType, actorName: ctx.actorName, action, entity, entityId, metadata });
}
export function policyValue(ctx: ActorContext, kind: Policy["kind"]): Policy | undefined {
  return getStore().policies.find((p) => p.organizationId === ctx.organizationId && p.kind === kind && p.enabled);
}
/** Rough PKR-equivalent for threshold checks (demo rates, documented). */
const TO_PKR: Record<Currency, number> = { PKR: 1, USD: 280, EUR: 300, GBP: 355, AED: 76 };
export const toPkrMinor = (minor: number, currency: Currency): number => Math.round(minor * TO_PKR[currency]);

// ---------------------------------------------------------------- org / customers
export function getOrganization(orgId: string): Organization { return { ...orgOf(getStore(), orgId) }; }
export function updateOrganization(ctx: ActorContext, patch: Partial<Organization>): Organization {
  const org = orgOf(getStore(), ctx.organizationId);
  const safe = { ...patch }; delete (safe as Partial<Organization>).id;
  Object.assign(org, safe);
  audit(ctx, "organization.updated", "organization", org.id, { fields: Object.keys(safe) });
  return { ...org };
}
function customerStats(store: Store, c: Customer): CustomerWithStats {
  const invs = store.invoices.filter((i) => i.organizationId === c.organizationId && i.customerId === c.id);
  return {
    ...c, invoiceCount: invs.length,
    lifetimeMinor: invs.filter((i) => i.status === "paid").reduce((s, i) => s + toPkrMinor(i.totalMinor, i.currency), 0),
    outstandingMinor: invs.filter((i) => i.status === "sent" || i.status === "overdue").reduce((s, i) => s + toPkrMinor(i.totalMinor - i.amountPaidMinor, i.currency), 0),
  };
}
export function listCustomers(ctx: ActorContext, search?: string): CustomerWithStats[] {
  const store = getStore();
  const q = search?.toLowerCase().trim();
  return store.customers
    .filter((c) => c.organizationId === ctx.organizationId)
    .filter((c) => !q || `${c.name} ${c.company} ${c.email}`.toLowerCase().includes(q))
    .map((c) => customerStats(store, c));
}
export function getCustomer(ctx: ActorContext, id: string): CustomerWithStats | null {
  const store = getStore();
  const c = store.customers.find((x) => x.id === id && x.organizationId === ctx.organizationId);
  return c ? customerStats(store, c) : null;
}
export function createCustomer(ctx: ActorContext, input: { name: string; email: string; company?: string; country?: string; notes?: string }): Customer {
  const store = getStore();
  const existing = store.customers.find((c) => c.organizationId === ctx.organizationId && c.email.toLowerCase() === input.email.toLowerCase());
  if (existing) throw new ServiceError(`A customer with email ${input.email} already exists (${existing.name}, id ${existing.id}).`, "duplicate");
  const customer: Customer = {
    id: uid("cus"), organizationId: ctx.organizationId, name: input.name, email: input.email,
    company: input.company ?? "", country: input.country ?? "", notes: input.notes ?? "",
    emailVerified: false, createdAt: iso(Date.now()),
  };
  store.customers.push(customer);
  audit(ctx, "customer.created", "customer", customer.id, { name: customer.name });
  return { ...customer };
}

// ---------------------------------------------------------------- invoices
export function listInvoices(ctx: ActorContext, filter: ListInvoicesFilter = {}): { invoices: InvoiceWithItems[]; total: number } {
  const store = getStore(); refreshOverdue(store);
  let rows = store.invoices.filter((i) => i.organizationId === ctx.organizationId);
  if (filter.status && filter.status !== "all") rows = rows.filter((i) => i.status === filter.status);
  if (filter.customerId) rows = rows.filter((i) => i.customerId === filter.customerId);
  if (filter.overdueOnly) rows = rows.filter((i) => i.status === "overdue");
  if (filter.from) rows = rows.filter((i) => i.issueDate >= filter.from!);
  if (filter.to) rows = rows.filter((i) => i.issueDate <= filter.to!);
  if (filter.search) {
    const q = filter.search.toLowerCase();
    rows = rows.filter((i) => {
      const cust = store.customers.find((c) => c.id === i.customerId);
      return i.number.toLowerCase().includes(q) || (cust?.name.toLowerCase().includes(q) ?? false) || (cust?.company.toLowerCase().includes(q) ?? false);
    });
  }
  const sort = filter.sort ?? "newest";
  rows = [...rows].sort((a, b) =>
    sort === "oldest" ? a.createdAt.localeCompare(b.createdAt)
    : sort === "amount_desc" ? b.totalMinor - a.totalMinor
    : sort === "amount_asc" ? a.totalMinor - b.totalMinor
    : sort === "due" ? a.dueDate.localeCompare(b.dueDate)
    : b.createdAt.localeCompare(a.createdAt));
  const total = rows.length;
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, filter.pageSize ?? 50));
  return { invoices: rows.slice((page - 1) * pageSize, page * pageSize).map((i) => withItems(store, i)), total };
}
export function getInvoice(ctx: ActorContext, id: string): InvoiceWithItems | null {
  const store = getStore(); refreshOverdue(store);
  const inv = store.invoices.find((i) => i.id === id && i.organizationId === ctx.organizationId);
  return inv ? withItems(store, inv) : null;
}
export function getInvoiceByToken(token: string): InvoiceWithItems | null {
  const store = getStore(); refreshOverdue(store);
  const inv = store.invoices.find((i) => i.publicToken === token);
  return inv ? withItems(store, inv) : null;
}
function nextNumber(store: Store, org: Organization): string {
  const n = org.nextInvoiceSeq++;
  return `${org.invoicePrefix}-${new Date().getFullYear()}-${String(n).padStart(4, "0")}`;
}
export function createInvoice(ctx: ActorContext, input: CreateInvoiceInput): InvoiceWithItems {
  const store = getStore();
  const org = orgOf(store, ctx.organizationId);
  const customer = store.customers.find((c) => c.id === input.customerId && c.organizationId === ctx.organizationId);
  if (!customer) throw notFound("Customer");
  if (!input.items.length) throw new ServiceError("An invoice needs at least one line item.", "validation");
  const taxRateBps = input.taxRateBps ?? org.taxRateBps;
  const discountMinor = input.discountMinor ?? 0;
  const totals = invoiceTotals(input.items, discountMinor, taxRateBps);
  const now = Date.now();
  const inv: Invoice = {
    id: uid("inv"), organizationId: ctx.organizationId, customerId: customer.id,
    number: nextNumber(store, org), status: "draft", currency: input.currency ?? org.currency,
    issueDate: input.issueDate ?? dateOnly(now), dueDate: input.dueDate,
    subtotalMinor: totals.subtotalMinor, discountMinor, taxMinor: totals.taxMinor, totalMinor: totals.totalMinor,
    amountPaidMinor: 0, notes: input.notes ?? "", publicToken: `pub_${randomBytes(12).toString("hex")}`,
    createdBy: ctx.actorType, createdByName: ctx.actorName, sentAt: null, paidAt: null,
    createdAt: iso(now), updatedAt: iso(now), recurring: input.recurring ?? "none", creditNoteForId: null,
  };
  store.invoices.push(inv);
  store.taxRateByInvoice.set(inv.id, taxRateBps);
  for (const it of input.items) store.items.push({
    id: uid("itm"), invoiceId: inv.id, description: it.description, quantity: it.quantity,
    unitPriceMinor: it.unitPriceMinor, amountMinor: Math.round(it.quantity * it.unitPriceMinor),
  });
  audit(ctx, "invoice.created", "invoice", inv.id, { number: inv.number, totalMinor: inv.totalMinor, currency: inv.currency, customer: customer.name });
  return withItems(store, inv);
}
export function updateDraftInvoice(ctx: ActorContext, id: string, patch: Partial<CreateInvoiceInput>): InvoiceWithItems {
  const store = getStore();
  const inv = findInvoice(store, ctx, id);
  if (inv.status !== "draft") throw new ServiceError(`Only draft invoices can be edited; ${inv.number} is ${inv.status}. Duplicate it or create a credit note instead.`, "invalid_state");
  if (patch.customerId) {
    if (!store.customers.some((c) => c.id === patch.customerId && c.organizationId === ctx.organizationId)) throw notFound("Customer");
    inv.customerId = patch.customerId;
  }
  if (patch.currency) inv.currency = patch.currency;
  if (patch.issueDate) inv.issueDate = patch.issueDate;
  if (patch.dueDate) inv.dueDate = patch.dueDate;
  if (patch.notes !== undefined) inv.notes = patch.notes;
  if (patch.recurring) inv.recurring = patch.recurring;
  if (patch.discountMinor !== undefined) inv.discountMinor = patch.discountMinor;
  if (patch.taxRateBps !== undefined) store.taxRateByInvoice.set(inv.id, patch.taxRateBps);
  if (patch.items) {
    store.items = store.items.filter((i) => i.invoiceId !== inv.id);
    for (const it of patch.items) store.items.push({ id: uid("itm"), invoiceId: inv.id, description: it.description, quantity: it.quantity, unitPriceMinor: it.unitPriceMinor, amountMinor: Math.round(it.quantity * it.unitPriceMinor) });
  }
  const items = store.items.filter((i) => i.invoiceId === inv.id);
  const totals = invoiceTotals(items, inv.discountMinor, store.taxRateByInvoice.get(inv.id) ?? orgOf(store, ctx.organizationId).taxRateBps);
  Object.assign(inv, { subtotalMinor: totals.subtotalMinor, taxMinor: totals.taxMinor, totalMinor: totals.totalMinor, updatedAt: iso(Date.now()) });
  audit(ctx, "invoice.updated", "invoice", inv.id, { number: inv.number, totalMinor: inv.totalMinor });
  return withItems(store, inv);
}
export function duplicateInvoice(ctx: ActorContext, id: string): InvoiceWithItems {
  const store = getStore();
  const src = findInvoice(store, ctx, id);
  const items = store.items.filter((i) => i.invoiceId === src.id).map((i) => ({ description: i.description, quantity: i.quantity, unitPriceMinor: Math.abs(i.unitPriceMinor) }));
  const due = dateOnly(Date.now() + Math.max(1, Math.round((Date.parse(src.dueDate) - Date.parse(src.issueDate)) / DAY)) * DAY);
  const copy = createInvoice(ctx, { customerId: src.customerId, currency: src.currency, dueDate: due, items, discountMinor: src.discountMinor, taxRateBps: store.taxRateByInvoice.get(src.id), notes: src.notes, recurring: src.recurring });
  audit(ctx, "invoice.duplicated", "invoice", copy.id, { from: src.number, number: copy.number });
  return copy;
}
export function createCreditNote(ctx: ActorContext, id: string): InvoiceWithItems {
  const store = getStore();
  const src = findInvoice(store, ctx, id);
  if (src.creditNoteForId) throw new ServiceError("Cannot create a credit note for a credit note.", "invalid_state");
  const org = orgOf(store, ctx.organizationId);
  const now = Date.now();
  const inv: Invoice = {
    ...src, id: uid("inv"), number: nextNumber(store, org), status: "sent",
    issueDate: dateOnly(now), dueDate: dateOnly(now),
    subtotalMinor: -src.subtotalMinor, discountMinor: -src.discountMinor, taxMinor: -src.taxMinor,
    totalMinor: -src.totalMinor, amountPaidMinor: 0,
    notes: `Credit note for ${src.number}. ${src.notes}`.trim(),
    publicToken: `pub_${randomBytes(12).toString("hex")}`,
    createdBy: ctx.actorType, createdByName: ctx.actorName, sentAt: iso(now), paidAt: null,
    createdAt: iso(now), updatedAt: iso(now), recurring: "none", creditNoteForId: src.id,
  };
  store.invoices.push(inv);
  for (const it of store.items.filter((i) => i.invoiceId === src.id)) store.items.push({
    id: uid("itm"), invoiceId: inv.id, description: `Credit: ${it.description}`, quantity: it.quantity,
    unitPriceMinor: -it.unitPriceMinor, amountMinor: -it.amountMinor,
  });
  audit(ctx, "invoice.credit_note_created", "invoice", inv.id, { number: inv.number, for: src.number, totalMinor: inv.totalMinor });
  return withItems(store, inv);
}
export function sendInvoice(ctx: ActorContext, id: string): { invoice: InvoiceWithItems; delivery: "sent" | "simulated" } {
  const store = getStore();
  const inv = findInvoice(store, ctx, id);
  if (inv.status === "void") throw new ServiceError(`Invoice ${inv.number} is void and cannot be sent.`, "invalid_state");
  if (inv.status === "paid") throw new ServiceError(`Invoice ${inv.number} is already paid.`, "invalid_state");
  const customer = store.customers.find((c) => c.id === inv.customerId && c.organizationId === ctx.organizationId);
  if (!customer) throw notFound("Customer");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const delivery = sendEmail({
    to: customer.email,
    subject: `Invoice ${inv.number} from ${orgOf(store, ctx.organizationId).name} — ${formatMoney(inv.totalMinor, inv.currency)}`,
    html: `<p>Dear ${customer.name},</p><p>Invoice <b>${inv.number}</b> for <b>${formatMoney(inv.totalMinor, inv.currency)}</b> is due ${inv.dueDate}.</p><p><a href="${base}/i/${inv.publicToken}">View &amp; pay invoice</a></p>`,
  });
  inv.status = inv.dueDate < dateOnly(Date.now()) ? "overdue" : "sent";
  inv.sentAt = iso(Date.now()); inv.updatedAt = iso(Date.now());
  audit(ctx, "invoice.sent", "invoice", inv.id, { number: inv.number, to: customer.email, delivery });
  emitWebhook(ctx.organizationId, "invoice.sent", { invoiceId: inv.id, number: inv.number, totalMinor: inv.totalMinor, currency: inv.currency, delivery });
  return { invoice: withItems(store, inv), delivery };
}
export function voidInvoice(ctx: ActorContext, id: string): InvoiceWithItems {
  const store = getStore();
  const inv = findInvoice(store, ctx, id);
  if (inv.status === "paid") throw new ServiceError(`Invoice ${inv.number} is paid; issue a credit note instead of voiding.`, "invalid_state");
  if (inv.status === "void") throw new ServiceError(`Invoice ${inv.number} is already void.`, "invalid_state");
  inv.status = "void"; inv.updatedAt = iso(Date.now());
  audit(ctx, "invoice.voided", "invoice", inv.id, { number: inv.number });
  emitWebhook(ctx.organizationId, "invoice.voided", { invoiceId: inv.id, number: inv.number });
  return withItems(store, inv);
}
export function recordPayment(ctx: ActorContext, invoiceId: string, amountMinor: number, method = "bank_transfer", note = ""): Payment {
  const store = getStore();
  const inv = findInvoice(store, ctx, invoiceId);
  if (inv.status === "void") throw new ServiceError(`Invoice ${inv.number} is void; payments cannot be recorded.`, "invalid_state");
  if (inv.status === "draft") throw new ServiceError(`Invoice ${inv.number} is still a draft; send it before recording payment.`, "invalid_state");
  if (amountMinor <= 0) throw new ServiceError("Payment amount must be positive.", "validation");
  const payment: Payment = {
    id: uid("pay"), organizationId: ctx.organizationId, invoiceId: inv.id, amountMinor,
    currency: inv.currency, method, note, recordedBy: ctx.actorType, recordedByName: ctx.actorName,
    createdAt: iso(Date.now()),
  };
  store.payments.push(payment);
  inv.amountPaidMinor += amountMinor;
  if (inv.amountPaidMinor >= inv.totalMinor) { inv.status = "paid"; inv.paidAt = iso(Date.now()); }
  inv.updatedAt = iso(Date.now());
  audit(ctx, "payment.recorded", "invoice", inv.id, { number: inv.number, amountMinor, method, status: inv.status });
  emitWebhook(ctx.organizationId, inv.status === "paid" ? "invoice.paid" : "payment.recorded", { invoiceId: inv.id, number: inv.number, amountMinor, currency: inv.currency });
  return { ...payment };
}
export function markPaid(ctx: ActorContext, id: string): InvoiceWithItems {
  const store = getStore();
  const inv = findInvoice(store, ctx, id);
  const remaining = inv.totalMinor - inv.amountPaidMinor;
  if (remaining > 0) recordPayment(ctx, id, remaining, "manual", "Marked paid from dashboard");
  else if (inv.status !== "paid") { inv.status = "paid"; inv.paidAt = iso(Date.now()); }
  return withItems(store, inv);
}
export function listPayments(ctx: ActorContext, invoiceId?: string): Payment[] {
  return getStore().payments
    .filter((p) => p.organizationId === ctx.organizationId && (!invoiceId || p.invoiceId === invoiceId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------------------------------------------------------------- approvals
export function requestApproval(ctx: ActorContext, action: Approval["action"], payload: Record<string, unknown>, summary: string): Approval {
  const store = getStore();
  const approval: Approval = {
    id: uid("apr"), organizationId: ctx.organizationId, action, payload, summary,
    status: "pending", requestedBy: ctx.actorName, decidedBy: null, rejectionReason: null,
    expiresAt: iso(Date.now() + 3 * DAY), createdAt: iso(Date.now()), decidedAt: null,
  };
  store.approvals.unshift(approval);
  audit(ctx, "approval.requested", "approval", approval.id, { action, summary });
  emitWebhook(ctx.organizationId, "approval.requested", { approvalId: approval.id, action, summary });
  notifyApprovalRequested({ summary, requestedBy: ctx.actorName, approvalId: approval.id });
  return approval;
}
export function listApprovals(ctx: ActorContext, status: Approval["status"] | "all" = "all"): Approval[] {
  const store = getStore();
  for (const a of store.approvals) if (a.status === "pending" && Date.parse(a.expiresAt) < Date.now()) a.status = "expired";
  return store.approvals.filter((a) => a.organizationId === ctx.organizationId && (status === "all" || a.status === status));
}
export function decideApproval(ctx: ActorContext, id: string, decision: "approved" | "rejected", opts: { reason?: string; edits?: Record<string, unknown> } = {}): Approval {
  const store = getStore();
  const approval = store.approvals.find((a) => a.id === id && a.organizationId === ctx.organizationId);
  if (!approval) throw notFound("Approval");
  if (approval.status !== "pending") throw new ServiceError(`Approval is already ${approval.status}.`, "invalid_state");
  if (Date.parse(approval.expiresAt) < Date.now()) { approval.status = "expired"; throw new ServiceError("This approval request has expired; ask the agent to request again.", "expired"); }
  if (opts.edits) approval.payload = { ...approval.payload, ...opts.edits };
  approval.decidedBy = ctx.actorName; approval.decidedAt = iso(Date.now());
  if (decision === "rejected") {
    approval.status = "rejected"; approval.rejectionReason = opts.reason ?? "No reason given";
    audit(ctx, "approval.rejected", "approval", approval.id, { action: approval.action, reason: approval.rejectionReason });
    return { ...approval };
  }
  const p = approval.payload;
  const invoiceId = String(p.invoiceId ?? "");
  // Execute as the human approver (agent requested, human authorized).
  if (approval.action === "send_invoice") sendInvoice(ctx, invoiceId);
  else if (approval.action === "void_invoice") voidInvoice(ctx, invoiceId);
  else if (approval.action === "record_payment") recordPayment(ctx, invoiceId, Number(p.amountMinor), String(p.method ?? "bank_transfer"), String(p.note ?? "Approved agent payment"));
  else if (approval.action === "send_reminder") {
    const inv = findInvoice(store, ctx, invoiceId);
    const customer = store.customers.find((c) => c.id === inv.customerId);
    if (customer) sendEmail({ to: customer.email, subject: `Reminder: invoice ${inv.number}`, html: `<p>${String(p.text ?? `Friendly reminder that invoice ${inv.number} (${formatMoney(inv.totalMinor - inv.amountPaidMinor, inv.currency)}) is due ${inv.dueDate}.`)}</p>` });
    audit(ctx, "reminder.sent", "invoice", inv.id, { number: inv.number, language: p.language ?? "en" });
  }
  approval.status = "approved";
  audit(ctx, "approval.approved", "approval", approval.id, { action: approval.action, edits: opts.edits ?? null });
  return { ...approval };
}

// ---------------------------------------------------------------- audit
export function listAudit(ctx: ActorContext, filter: { actorType?: "human" | "agent" | "all"; search?: string; page?: number; pageSize?: number } = {}): { entries: typeof getStore extends () => infer S ? S extends { audit: (infer E)[] } ? E[] : never : never; total: number } {
  let rows = getStore().audit.filter((a) => a.organizationId === ctx.organizationId);
  if (filter.actorType && filter.actorType !== "all") rows = rows.filter((a) => a.actorType === filter.actorType);
  if (filter.search) { const q = filter.search.toLowerCase(); rows = rows.filter((a) => `${a.action} ${a.actorName} ${JSON.stringify(a.metadata)}`.toLowerCase().includes(q)); }
  rows = [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const page = Math.max(1, filter.page ?? 1); const pageSize = Math.min(200, filter.pageSize ?? 50);
  return { entries: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length };
}
export function verifyAuditChain(ctx: ActorContext): { ok: boolean; checked: number; brokenAtId?: string } {
  const rows = getStore().audit.filter((a) => a.organizationId === ctx.organizationId);
  let prev = "GENESIS";
  for (const e of rows) {
    if (e.prevHash !== prev) return { ok: false, checked: rows.length, brokenAtId: e.id };
    const expected = sha256(e.prevHash + JSON.stringify({ ...e, hash: undefined }));
    if (expected !== e.hash) return { ok: false, checked: rows.length, brokenAtId: e.id };
    prev = e.hash;
  }
  return { ok: true, checked: rows.length };
}

// ---------------------------------------------------------------- api keys / kill switch / policies
export function listApiKeys(ctx: ActorContext): Omit<ApiKey, "keyHash">[] {
  return getStore().apiKeys.filter((k) => k.organizationId === ctx.organizationId).map((k) => { const { keyHash, ...rest } = k; void keyHash; return rest; });
}
export function createApiKey(ctx: ActorContext, input: { name: string; scopes: Scope[]; dailyActionBudget?: number; expiresAt?: string | null }): { apiKey: Omit<ApiKey, "keyHash">; rawKey: string } {
  const store = getStore();
  const rawKey = `ai_live_${randomBytes(24).toString("base64url")}`;
  const key: ApiKey = {
    id: uid("key"), organizationId: ctx.organizationId, name: input.name, prefix: rawKey.slice(0, 12),
    keyHash: sha256(rawKey), scopes: input.scopes, lastUsedAt: null, revokedAt: null, paused: false,
    expiresAt: input.expiresAt ?? null, dailyActionBudget: input.dailyActionBudget ?? 200,
    actionsToday: 0, actionsDate: dateOnly(Date.now()), createdAt: iso(Date.now()),
  };
  store.apiKeys.push(key);
  audit(ctx, "api_key.created", "api_key", key.id, { name: key.name, scopes: key.scopes });
  const { keyHash, ...rest } = key; void keyHash;
  return { apiKey: rest, rawKey };
}
export function revokeApiKey(ctx: ActorContext, id: string): void {
  const key = getStore().apiKeys.find((k) => k.id === id && k.organizationId === ctx.organizationId);
  if (!key) throw notFound("API key");
  key.revokedAt = iso(Date.now());
  audit(ctx, "api_key.revoked", "api_key", key.id, { name: key.name });
}
export function setApiKeyPaused(ctx: ActorContext, id: string, paused: boolean): void {
  const key = getStore().apiKeys.find((k) => k.id === id && k.organizationId === ctx.organizationId);
  if (!key) throw notFound("API key");
  key.paused = paused;
  audit(ctx, paused ? "api_key.paused" : "api_key.resumed", "api_key", key.id, { name: key.name });
}
export function setKillSwitch(ctx: ActorContext, suspended: boolean): Organization {
  const org = orgOf(getStore(), ctx.organizationId);
  org.agentsSuspended = suspended;
  audit(ctx, suspended ? "agents.suspended" : "agents.resumed", "organization", org.id, {});
  return { ...org };
}
export function listPolicies(ctx: ActorContext): Policy[] {
  return getStore().policies.filter((p) => p.organizationId === ctx.organizationId).map((p) => ({ ...p }));
}
export function upsertPolicy(ctx: ActorContext, policy: Omit<Policy, "organizationId">): Policy {
  const store = getStore();
  const existing = store.policies.find((p) => p.id === policy.id && p.organizationId === ctx.organizationId);
  if (existing) Object.assign(existing, policy);
  else store.policies.push({ ...policy, organizationId: ctx.organizationId });
  audit(ctx, "policy.upserted", "policy", policy.id, { kind: policy.kind, value: policy.value, enabled: policy.enabled });
  return { ...policy, organizationId: ctx.organizationId };
}

// ---------------------------------------------------------------- summary / forecast / collections
export function dashboardSummary(ctx: ActorContext): DashboardSummary {
  const store = getStore(); refreshOverdue(store);
  const org = orgOf(store, ctx.organizationId);
  const invs = store.invoices.filter((i) => i.organizationId === ctx.organizationId);
  const now = new Date(); const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const paid = invs.filter((i) => i.status === "paid");
  const revenueThisMonthMinor = store.payments
    .filter((p) => p.organizationId === ctx.organizationId && p.createdAt.startsWith(monthKey))
    .reduce((s, p) => s + toPkrMinor(p.amountMinor, p.currency), 0);
  const open = invs.filter((i) => i.status === "sent" || i.status === "overdue");
  const overdue = invs.filter((i) => i.status === "overdue");
  const days = paid.filter((i) => i.paidAt).map((i) => (Date.parse(i.paidAt!) - Date.parse(i.issueDate)) / DAY);
  const revenueByMonth = Array.from({ length: 6 }, (_, k) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - k), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return {
      month: d.toLocaleString("en", { month: "short", year: "numeric" }),
      revenueMinor: store.payments.filter((p) => p.organizationId === ctx.organizationId && p.createdAt.startsWith(key))
        .reduce((s, p) => s + toPkrMinor(p.amountMinor, p.currency), 0),
    };
  });
  const statusCounts = Object.fromEntries((["draft", "sent", "paid", "overdue", "void"] as InvoiceStatus[]).map((s) => [s, invs.filter((i) => i.status === s).length])) as Record<InvoiceStatus, number>;
  const byCustomer = new Map<string, number>();
  for (const i of paid) byCustomer.set(i.customerId, (byCustomer.get(i.customerId) ?? 0) + toPkrMinor(i.totalMinor, i.currency));
  const topCustomers = [...byCustomer.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([customerId, lifetimeMinor]) => ({ customerId, name: store.customers.find((c) => c.id === customerId)?.name ?? "Unknown", lifetimeMinor }));
  const needsAttention = [
    ...overdue.slice(0, 5).map((i) => ({ invoiceId: i.id, number: i.number, customerName: store.customers.find((c) => c.id === i.customerId)?.name ?? "", reason: `Overdue since ${i.dueDate}`, totalMinor: i.totalMinor - i.amountPaidMinor, currency: i.currency })),
    ...invs.filter((i) => i.status === "draft").slice(0, 3).map((i) => ({ invoiceId: i.id, number: i.number, customerName: store.customers.find((c) => c.id === i.customerId)?.name ?? "", reason: "Draft not sent", totalMinor: i.totalMinor, currency: i.currency })),
  ];
  return {
    revenueThisMonthMinor,
    outstandingMinor: open.reduce((s, i) => s + toPkrMinor(i.totalMinor - i.amountPaidMinor, i.currency), 0),
    overdueMinor: overdue.reduce((s, i) => s + toPkrMinor(i.totalMinor - i.amountPaidMinor, i.currency), 0),
    overdueCount: overdue.length,
    avgDaysToPay: days.length ? Math.round((days.reduce((a, b) => a + b, 0) / days.length) * 10) / 10 : null,
    currency: org.currency, revenueByMonth, statusCounts, topCustomers, needsAttention,
  };
}
function customerAvgDelayDays(store: Store, orgId: string, customerId: string): number {
  const paid = store.invoices.filter((i) => i.organizationId === orgId && i.customerId === customerId && i.status === "paid" && i.paidAt);
  if (!paid.length) return 0;
  return paid.reduce((s, i) => s + (Date.parse(i.paidAt!) - Date.parse(i.dueDate)) / DAY, 0) / paid.length;
}
export function forecast(ctx: ActorContext): { next30: ForecastPoint[]; next60TotalMinor: number; method: string } {
  const store = getStore(); refreshOverdue(store);
  const open = store.invoices.filter((i) => i.organizationId === ctx.organizationId && (i.status === "sent" || i.status === "overdue"));
  const now = Date.now();
  const buckets = [0, 0, 0, 0]; let next60 = 0;
  for (const inv of open) {
    const delay = customerAvgDelayDays(store, ctx.organizationId, inv.customerId);
    const expectedAt = Date.parse(inv.dueDate) + delay * DAY;
    const amount = toPkrMinor(inv.totalMinor - inv.amountPaidMinor, inv.currency);
    const daysOut = (expectedAt - now) / DAY;
    if (daysOut <= 60) next60 += amount;
    const idx = daysOut <= 7 ? 0 : daysOut <= 14 ? 1 : daysOut <= 21 ? 2 : daysOut <= 30 ? 3 : -1;
    if (idx >= 0) buckets[idx] += amount;
  }
  const labels = ["Next 7 days", "Days 8–14", "Days 15–21", "Days 22–30"];
  return {
    next30: buckets.map((expectedMinor, i) => ({ label: labels[i], expectedMinor, basis: "Open invoices weighted by each customer's average days-to-pay vs due date" })),
    next60TotalMinor: next60,
    method: "Explainable: each open invoice's expected date = due date + that customer's historical average delay (paid invoices). Overdue invoices count in the first bucket. Amounts converted to PKR at demo rates.",
  };
}
export function reminderDraft(inv: Invoice, customerName: string, language: "en" | "ur" | "roman_ur", tone: "friendly" | "firm" | "final"): string {
  const amount = formatMoney(inv.totalMinor - inv.amountPaidMinor, inv.currency);
  const daysOver = Math.max(0, Math.floor((Date.now() - Date.parse(inv.dueDate)) / DAY));
  if (language === "ur") return `السلام علیکم ${customerName}،\n\n${tone === "final" ? "یہ آخری یاد دہانی ہے۔ " : ""}انوائس ${inv.number} کی رقم ${amount} مورخہ ${inv.dueDate} کو واجب الادا تھی (${daysOver} دن تاخیر)۔ براہ کرم جلد ادائیگی کریں۔\n\nشکریہ،\nFrontFlow Labs`;
  if (language === "roman_ur") return `Assalam o Alaikum ${customerName},\n\n${tone === "final" ? "Ye akhri reminder hai. " : tone === "firm" ? "Dobara yaad dehani karwa rahe hain. " : "Umeed hai aap khairiyat se honge. "}Invoice ${inv.number} ki raqam ${amount} ${inv.dueDate} ko due thi (${daysOver} din late). Barah-e-karam jald payment kar dein.\n\nShukriya,\nFrontFlow Labs`;
  return `Hi ${customerName},\n\n${tone === "final" ? "This is a final reminder. " : tone === "firm" ? "Following up again — " : "Hope you're well. "}Invoice ${inv.number} for ${amount} was due on ${inv.dueDate} (${daysOver} days overdue). Please arrange payment at your earliest convenience${tone === "final" ? " to avoid service suspension and late fees" : ""}.\n\nThank you,\nFrontFlow Labs`;
}
export function collections(ctx: ActorContext): { invoice: InvoiceWithItems; tone: "friendly" | "firm" | "final"; drafts: Record<"en" | "ur" | "roman_ur", string> }[] {
  const store = getStore(); refreshOverdue(store);
  return store.invoices
    .filter((i) => i.organizationId === ctx.organizationId && i.status === "overdue")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((inv) => {
      const days = (Date.now() - Date.parse(inv.dueDate)) / DAY;
      const tone = days < 7 ? "friendly" : days < 30 ? "firm" : "final";
      const name = store.customers.find((c) => c.id === inv.customerId)?.name ?? "there";
      return {
        invoice: withItems(store, inv), tone: tone as "friendly" | "firm" | "final",
        drafts: { en: reminderDraft(inv, name, "en", tone as never), ur: reminderDraft(inv, name, "ur", tone as never), roman_ur: reminderDraft(inv, name, "roman_ur", tone as never) },
      };
    });
}

// ---------------------------------------------------------------- NL search / intake
export function parseNlSearch(ctx: ActorContext, query: string): { filter: ListInvoicesFilter; explanation: string; results: InvoiceWithItems[] } {
  const store = getStore();
  const q = query.toLowerCase();
  const filter: ListInvoicesFilter = { pageSize: 50 };
  const parts: string[] = [];
  for (const s of ["draft", "sent", "paid", "overdue", "void"] as InvoiceStatus[]) {
    if (new RegExp(`\\b${s}\\b`).test(q)) { filter.status = s; parts.push(`status=${s}`); }
  }
  if (/\bunpaid\b|\boutstanding\b/.test(q)) { filter.overdueOnly = false; filter.status = "sent"; parts.push("unpaid (sent)"); }
  const cust = store.customers.filter((c) => c.organizationId === ctx.organizationId)
    .find((c) => q.includes(c.name.toLowerCase()) || q.includes(c.company.toLowerCase()) || q.includes(c.name.split(" ")[0].toLowerCase()));
  if (cust) { filter.customerId = cust.id; parts.push(`customer=${cust.name}`); }
  const amountMatch = q.match(/(over|above|more than|under|below|less than)\s+(?:pkr|rs\.?|usd|\$)?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lac|m|million)?/);
  let minMinor: number | undefined; let maxMinor: number | undefined;
  if (amountMatch) {
    let amt = parseFloat(amountMatch[2].replace(/,/g, ""));
    if (amountMatch[3] === "k") amt *= 1_000;
    if (amountMatch[3] === "lakh" || amountMatch[3] === "lac") amt *= 100_000;
    if (amountMatch[3] === "m" || amountMatch[3] === "million") amt *= 1_000_000;
    if (/over|above|more/.test(amountMatch[1])) { minMinor = amt * 100; parts.push(`total > ${amt.toLocaleString()}`); }
    else { maxMinor = amt * 100; parts.push(`total < ${amt.toLocaleString()}`); }
  }
  if (/\bthis month\b/.test(q)) { const d = new Date(); filter.from = dateOnly(new Date(d.getFullYear(), d.getMonth(), 1).getTime()); parts.push("issued this month"); }
  if (/\blast month\b/.test(q)) { const d = new Date(); filter.from = dateOnly(new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime()); filter.to = dateOnly(new Date(d.getFullYear(), d.getMonth(), 0).getTime()); parts.push("issued last month"); }
  // Parameterised filter only — never raw SQL / eval.
  let results = listInvoices(ctx, filter).invoices;
  if (minMinor !== undefined) results = results.filter((i) => toPkrMinor(i.totalMinor, i.currency) > minMinor!);
  if (maxMinor !== undefined) results = results.filter((i) => toPkrMinor(i.totalMinor, i.currency) < maxMinor!);
  return { filter, explanation: parts.length ? `Interpreted as: ${parts.join(", ")}` : "No filters recognised — showing recent invoices. Try “overdue invoices for Ayesha over 100k”.", results };
}

export function pasteIntakeMock(text: string): IntakeResult {
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ?? "";
  const currency: Currency = /\$|usd/i.test(text) ? "USD" : /€|eur/i.test(text) ? "EUR" : /£|gbp/i.test(text) ? "GBP" : /aed|dirham/i.test(text) ? "AED" : "PKR";
  const nameMatch = text.match(/(?:bill(?:ing)? to|client|customer|for|invoice for)[:\s]+([A-Z][A-Za-z .&-]{2,40})/i);
  const customerName = nameMatch?.[1]?.trim().replace(/\s+(for|at|on)$/i, "") ?? "";
  const dueDays = text.match(/due (?:in )?(\d{1,3}) days/i) ?? text.match(/net (\d{1,3})/i);
  const dueDate = dateOnly(Date.now() + (dueDays ? Number(dueDays[1]) : 15) * DAY);
  const items: IntakeResult["items"] = [];
  for (const line of text.split(/\n|;/).map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^[-*•]?\s*(.{3,80}?)\s*(?:x\s*(\d+(?:\.\d+)?))?\s*[-–:]\s*(?:pkr|rs\.?|usd|\$|€|£)?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh)?$/i)
      ?? line.match(/^[-*•]?\s*(.{3,80}?)\s+(?:pkr|rs\.?|usd|\$|€|£)\s*([\d,]+(?:\.\d+)?)\s*(k|lakh)?$/i);
    if (m) {
      const hasQty = m.length === 5;
      let amt = parseFloat((hasQty ? m[3] : m[2]).replace(/,/g, ""));
      const suffix = hasQty ? m[4] : m[3];
      if (suffix?.toLowerCase() === "k") amt *= 1_000;
      if (suffix?.toLowerCase() === "lakh") amt *= 100_000;
      if (amt > 0) items.push({ description: m[1].trim(), quantity: hasQty && m[2] ? Number(m[2]) : 1, unitPriceMinor: Math.round(amt * 100) });
    }
  }
  if (!items.length) {
    const total = text.match(/(?:total|amount|fee|price)[:\s]*(?:pkr|rs\.?|usd|\$)?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh)?/i);
    if (total) {
      let amt = parseFloat(total[1].replace(/,/g, ""));
      if (total[2]?.toLowerCase() === "k") amt *= 1_000;
      if (total[2]?.toLowerCase() === "lakh") amt *= 100_000;
      items.push({ description: "Services (extracted — please review)", quantity: 1, unitPriceMinor: Math.round(amt * 100) });
    }
  }
  return {
    customerName, customerEmail: email, currency, dueDate, items,
    confidence: {
      customerName: customerName ? 0.8 : 0.2, customerEmail: email ? 0.95 : 0.1,
      currency: 0.85, dueDate: dueDays ? 0.9 : 0.5, items: items.length ? 0.75 : 0.1,
    },
    rawExcerpt: text.slice(0, 500), mode: "mock",
  };
}
export async function pasteIntakeAsync(text: string): Promise<IntakeResult> {
  if (llmConfigured()) {
    const out = await llmJson(`Extract invoice fields from this text as JSON {customerName, customerEmail, currency (one of ${CURRENCIES.join("/")}), dueInDays, items:[{description, quantity, unitPriceMajor}]}. Text:\n${text.slice(0, 4000)}`);
    if (out && Array.isArray(out.items)) {
      try {
        return {
          customerName: String(out.customerName ?? ""), customerEmail: String(out.customerEmail ?? ""),
          currency: (CURRENCIES as readonly string[]).includes(String(out.currency)) ? (out.currency as Currency) : "PKR",
          dueDate: dateOnly(Date.now() + (Number(out.dueInDays) || 15) * DAY),
          items: (out.items as Record<string, unknown>[]).slice(0, 50).map((i) => ({
            description: String(i.description ?? "Service").slice(0, 300),
            quantity: Math.max(0.01, Number(i.quantity) || 1),
            unitPriceMinor: Math.round((Number(i.unitPriceMajor) || 0) * 100),
          })),
          confidence: { customerName: 0.85, customerEmail: 0.9, currency: 0.9, dueDate: 0.8, items: 0.85 },
          rawExcerpt: text.slice(0, 500), mode: "llm",
        };
      } catch (e) { log("warn", "intake_llm_parse_failed", { message: String(e) }); }
    }
  }
  return pasteIntakeMock(text);
}

// ---------------------------------------------------------------- usage / webhooks / export
export function agentUsage(ctx: ActorContext): AgentUsage[] {
  const rows = getStore().audit.filter((a) => a.organizationId === ctx.organizationId && a.actorType === "agent");
  const map = new Map<string, AgentUsage>();
  for (const a of rows) {
    const u = map.get(a.actorName) ?? { agentName: a.actorName, actions: 0, approvalsRequested: 0, lastActive: null };
    u.actions++; if (a.action === "approval.requested") u.approvalsRequested++;
    if (!u.lastActive || a.createdAt > u.lastActive) u.lastActive = a.createdAt;
    map.set(a.actorName, u);
  }
  return [...map.values()].sort((a, b) => b.actions - a.actions);
}
export function webhookDeliveries(ctx: ActorContext) {
  return getStore().webhookDeliveries.filter((d) => d.organizationId === ctx.organizationId);
}
const csvCell = (v: unknown): string => `"${String(v ?? "").replace(/"/g, '""')}"`;
export function exportOrgData(ctx: ActorContext, format: "json" | "csv"): string {
  const store = getStore();
  const invoices = listInvoices(ctx, { pageSize: 200 }).invoices;
  const customers = listCustomers(ctx);
  if (format === "json") return JSON.stringify({ exportedAt: iso(Date.now()), organization: getOrganization(ctx.organizationId), customers, invoices, payments: listPayments(ctx) }, null, 2);
  const head = ["number", "customer", "status", "currency", "issueDate", "dueDate", "totalMinor", "amountPaidMinor"];
  const lines = invoices.map((i) => [i.number, i.customer?.name ?? "", i.status, i.currency, i.issueDate, i.dueDate, i.totalMinor, i.amountPaidMinor].map(csvCell).join(","));
  void store;
  return [head.join(","), ...lines].join("\n");
}

// ---------------------------------------------------------------- auth resolution / misc platform
export function resolveApiKey(raw: string): { ctx: ActorContext; key: ApiKey } | null {
  const store = getStore();
  const key = store.apiKeys.find((k) => k.keyHash === sha256(raw));
  if (!key) return null;
  return { key, ctx: { organizationId: key.organizationId, actorType: "agent", actorName: key.name, scopes: key.scopes, apiKeyId: key.id } };
}
export function resolveOAuthToken(raw: string): ActorContext | null {
  const store = getStore();
  const tok = store.oauthTokens.find((t) => t.tokenHash === sha256(raw) && t.expiresAt > Date.now());
  if (!tok) return null;
  const client = store.oauthClients.find((c) => c.clientId === tok.clientId);
  return { organizationId: tok.organizationId, actorType: "agent", actorName: client?.clientName ?? "OAuth client", scopes: tok.scopes };
}
export function generateRecurring(): { generated: string[] } {
  const store = getStore(); refreshOverdue(store);
  const generated: string[] = [];
  const today = dateOnly(Date.now());
  for (const src of [...store.invoices]) {
    if (src.recurring === "none" || src.status === "void") continue;
    const periodDays = src.recurring === "weekly" ? 7 : 30;
    const nextDue = Date.parse(src.issueDate) + periodDays * DAY;
    if (nextDue > Date.now()) continue;
    const already = store.invoices.some((i) => i.organizationId === src.organizationId && i.customerId === src.customerId && i.issueDate >= today && i.id !== src.id && i.notes.includes(`Recurring from ${src.number}`));
    if (already) continue;
    const ctx: ActorContext = { organizationId: src.organizationId, actorType: "human", actorName: "Recurring cron", scopes: [] };
    const items = store.items.filter((i) => i.invoiceId === src.id).map((i) => ({ description: i.description, quantity: i.quantity, unitPriceMinor: Math.abs(i.unitPriceMinor) }));
    const copy = createInvoice(ctx, { customerId: src.customerId, currency: src.currency, dueDate: dateOnly(Date.now() + 15 * DAY), items, discountMinor: src.discountMinor, notes: `Recurring from ${src.number}`, recurring: src.recurring });
    src.recurring = "none"; // chain moves to the new invoice
    generated.push(copy.number);
  }
  return { generated };
}
export function applyLateFees(ctx: ActorContext): { updated: string[] } {
  const policy = policyValue(ctx, "late_fee_percent");
  if (!policy) return { updated: [] };
  const store = getStore(); refreshOverdue(store);
  const updated: string[] = [];
  for (const inv of store.invoices.filter((i) => i.organizationId === ctx.organizationId && i.status === "overdue" && !i.notes.includes("[late-fee-applied]"))) {
    const fee = Math.round((inv.totalMinor - inv.amountPaidMinor) * (policy.value / 100));
    if (fee <= 0) continue;
    inv.totalMinor += fee; inv.notes = `${inv.notes} [late-fee-applied]`.trim();
    audit(ctx, "invoice.late_fee_applied", "invoice", inv.id, { number: inv.number, feeMinor: fee, percent: policy.value });
    updated.push(inv.number);
  }
  return { updated };
}
export function deleteAccount(ctx: ActorContext): { deleted: boolean; note: string } {
  // Demo mode: wipe this org's records, then the caller may reseed. Production
  // path deletes rows in Postgres inside a transaction (see docs/security.md).
  const store = getStore();
  const orgId = ctx.organizationId;
  audit(ctx, "account.deletion_requested", "organization", orgId, {});
  store.customers = store.customers.filter((c) => c.organizationId !== orgId);
  const invIds = new Set(store.invoices.filter((i) => i.organizationId === orgId).map((i) => i.id));
  store.items = store.items.filter((i) => !invIds.has(i.invoiceId));
  store.invoices = store.invoices.filter((i) => i.organizationId !== orgId);
  store.payments = store.payments.filter((p) => p.organizationId !== orgId);
  store.apiKeys = store.apiKeys.filter((k) => k.organizationId !== orgId);
  store.approvals = store.approvals.filter((a) => a.organizationId !== orgId);
  store.policies = store.policies.filter((p) => p.organizationId !== orgId);
  store.organizations = store.organizations.filter((o) => o.id !== orgId);
  return { deleted: true, note: "Organization data deleted from the demo store. Reloading the demo reseeds sample data (demo mode only)." };
}
export { withItems, findInvoice, audit as auditAs, orgOf };
