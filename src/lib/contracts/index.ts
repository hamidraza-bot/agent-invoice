/**
 * SHARED CONTRACT — AgentInvoice
 * Both modules build against this file. Do not change shapes without updating
 * PROGRESS.md and notifying the other module.
 *
 * Module 1 (human product): src/app/** pages, src/components/**, design system.
 * Module 2 (agent & backend): src/lib/db, src/lib/services, src/lib/mcp,
 *   src/app/api/**, tests, evals, docs, CI.
 * Money is ALWAYS integer minor units (paisa/cents). Dates are ISO strings.
 */
import { z } from "zod";

export const CURRENCIES = ["PKR", "USD", "EUR", "GBP", "AED"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const INVOICE_STATUSES = ["draft", "sent", "paid", "overdue", "void"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const SCOPES = [
  "customers:read", "customers:write",
  "invoices:read", "invoices:write",
  "payments:write", "approvals:request",
] as const;
export type Scope = (typeof SCOPES)[number];

export interface Organization {
  id: string; name: string; slug: string;
  currency: Currency; taxRateBps: number; // basis points, 1700 = 17%
  invoicePrefix: string; nextInvoiceSeq: number;
  logoUrl: string | null; accentColor: string; footerMessage: string;
  template: "minimal" | "classic" | "bold";
  agentsSuspended: boolean; // kill switch
  createdAt: string;
}
export interface User { id: string; organizationId: string; name: string; email: string; role: "owner" | "admin" | "member"; }
export interface Customer {
  id: string; organizationId: string; name: string; email: string;
  company: string; country: string; notes: string; emailVerified: boolean;
  createdAt: string;
}
export interface InvoiceItem {
  id: string; invoiceId: string; description: string;
  quantity: number; unitPriceMinor: number; amountMinor: number;
}
export interface Invoice {
  id: string; organizationId: string; customerId: string;
  number: string; // INV-2026-0001
  status: InvoiceStatus; currency: Currency;
  issueDate: string; dueDate: string;
  subtotalMinor: number; discountMinor: number; taxMinor: number; totalMinor: number;
  amountPaidMinor: number; notes: string; publicToken: string;
  createdBy: "human" | "agent"; createdByName: string;
  sentAt: string | null; paidAt: string | null; createdAt: string; updatedAt: string;
  recurring: "none" | "weekly" | "monthly"; creditNoteForId: string | null;
}
export interface Payment {
  id: string; organizationId: string; invoiceId: string;
  amountMinor: number; currency: Currency; method: string; note: string;
  recordedBy: "human" | "agent"; recordedByName: string; createdAt: string;
}
export interface ApiKey {
  id: string; organizationId: string; name: string; // agent identity name
  prefix: string; keyHash: string; // SHA-256 hex, never the raw key
  scopes: Scope[]; lastUsedAt: string | null; revokedAt: string | null;
  paused: boolean; expiresAt: string | null;
  dailyActionBudget: number; actionsToday: number; actionsDate: string;
  createdAt: string;
}
export type ApprovalAction = "send_invoice" | "void_invoice" | "record_payment" | "send_reminder";
export interface Approval {
  id: string; organizationId: string; action: ApprovalAction;
  payload: Record<string, unknown>; summary: string;
  status: "pending" | "approved" | "rejected" | "expired";
  requestedBy: string; // agent name
  decidedBy: string | null; rejectionReason: string | null;
  expiresAt: string; createdAt: string; decidedAt: string | null;
}
export interface AuditEntry {
  id: string; organizationId: string;
  actorType: "human" | "agent"; actorName: string;
  action: string; entity: string; entityId: string;
  metadata: Record<string, unknown>; createdAt: string;
  prevHash: string; hash: string; // hash-chained, tamper-evident
}
export interface Policy {
  id: string; organizationId: string; name: string; enabled: boolean;
  kind:
    | "auto_approve_payment_under"      // valueMinor + currency
    | "approval_required_above"         // valueMinor + currency
    | "agent_never_void"                // agentName
    | "max_agent_actions_per_hour"      // value
    | "block_unverified_email_send"     // boolean rule
    | "late_fee_percent";               // value = percent
  value: number; currency: Currency | null; agentName: string | null;
}
export interface WebhookEndpoint { id: string; organizationId: string; url: string; secretHash: string; events: string[]; }
export interface WebhookDelivery { id: string; organizationId: string; endpointId: string; event: string; status: "delivered" | "failed" | "simulated"; createdAt: string; detail: string; }

/** Who is calling a service function. Tenant isolation: every query filters by organizationId. */
export interface ActorContext {
  organizationId: string;
  actorType: "human" | "agent";
  actorName: string; // "Hamid (Dashboard)" or agent/key name e.g. "Claude"
  scopes: Scope[]; // humans get all scopes
  apiKeyId?: string;
}

/** MCP tool names — the exact public surface. */
export const MCP_TOOLS = [
  "list_customers", "get_customer", "create_customer",
  "create_invoice", "update_draft_invoice", "get_invoice", "list_invoices",
  "find_overdue_invoices", "get_dashboard_summary",
  "record_payment", "request_send_invoice", "request_void_invoice",
  "draft_payment_reminder",
] as const;
export type McpToolName = (typeof MCP_TOOLS)[number];

/** Every write tool accepts these. */
export const writeOptionsSchema = z.object({
  idempotency_key: z.string().min(8).max(128).optional()
    .describe("Unique key so a retry never creates a duplicate. Reuse the same key when retrying the same intended action."),
  dry_run: z.boolean().optional()
    .describe("If true, return exactly what would change without changing anything."),
});
export type WriteOptions = z.infer<typeof writeOptionsSchema>;

export const lineItemSchema = z.object({
  description: z.string().min(1).max(300),
  quantity: z.number().positive().max(100000),
  unit_price_minor: z.number().int().nonnegative().max(1_000_000_000_000)
    .describe("Price per unit in minor units (paisa/cents). PKR 50,000 = 5000000."),
});

export interface ToolResult {
  ok: boolean;
  message: string; // concise, human/LLM readable
  data?: unknown;
  approvalId?: string;
  dashboardUrl?: string;
  dryRun?: boolean;
}

export interface DashboardSummary {
  revenueThisMonthMinor: number; outstandingMinor: number; overdueMinor: number;
  overdueCount: number; avgDaysToPay: number | null; currency: Currency;
  revenueByMonth: { month: string; revenueMinor: number }[];
  statusCounts: Record<InvoiceStatus, number>;
  topCustomers: { customerId: string; name: string; lifetimeMinor: number }[];
  needsAttention: { invoiceId: string; number: string; customerName: string; reason: string; totalMinor: number; currency: Currency }[];
}

export const DEMO_ORG_ID = "org_demo";
export const DEMO_USER: User = { id: "user_demo", organizationId: DEMO_ORG_ID, name: "Hamid Raza", email: "hamid@frontflow.example", role: "owner" };
/** Seeded demo API key (demo org only, clearly labelled; rotate/disable in production). */
export const DEMO_API_KEY = "ai_demo_claude_7f3k9x2m8q4w6e1r5t0y";
export const DEMO_AGENT_NAME = "Claude (demo)";

export function formatMoney(minor: number, currency: Currency, locale = "en-PK"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: minor % 100 === 0 ? 0 : 2 })
    .format(minor / 100);
}
export function invoiceTotals(items: { quantity: number; unitPriceMinor: number }[], discountMinor: number, taxRateBps: number) {
  const subtotalMinor = items.reduce((s, i) => s + Math.round(i.quantity * i.unitPriceMinor), 0);
  const taxable = Math.max(0, subtotalMinor - discountMinor);
  const taxMinor = Math.round((taxable * taxRateBps) / 10000);
  return { subtotalMinor, taxMinor, totalMinor: taxable + taxMinor };
}
