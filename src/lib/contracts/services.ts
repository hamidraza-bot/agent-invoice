/**
 * Service-layer contract. Module 2 implements these in src/lib/services/index.ts.
 * Module 1 (UI) imports ONLY from "@/lib/services" and "@/lib/contracts".
 * All functions are synchronous over the seeded demo store OR async-safe:
 * implementers return values directly; UI may `await` them either way.
 */
import type {
  ActorContext, ApiKey, Approval, AuditEntry, Currency, Customer,
  DashboardSummary, Invoice, InvoiceItem, InvoiceStatus, McpToolName,
  Organization, Payment, Policy, Scope, ToolResult, WebhookDelivery,
} from "./index";
import { DEMO_ORG_ID, SCOPES } from "./index";

export const HUMAN_CTX: ActorContext = {
  organizationId: DEMO_ORG_ID, actorType: "human",
  actorName: "Hamid Raza (Dashboard)", scopes: [...SCOPES],
};

export interface InvoiceWithItems extends Invoice { items: InvoiceItem[]; customer: Customer | null; }
export interface CustomerWithStats extends Customer { invoiceCount: number; lifetimeMinor: number; outstandingMinor: number; }
export interface CreateInvoiceInput {
  customerId: string; currency?: Currency; issueDate?: string; dueDate: string;
  items: { description: string; quantity: number; unitPriceMinor: number }[];
  discountMinor?: number; taxRateBps?: number; notes?: string;
  recurring?: "none" | "weekly" | "monthly";
}
export interface ListInvoicesFilter {
  status?: InvoiceStatus | "all"; customerId?: string; search?: string;
  from?: string; to?: string; overdueOnly?: boolean;
  sort?: "newest" | "oldest" | "amount_desc" | "amount_asc" | "due";
  page?: number; pageSize?: number;
}
export interface ForecastPoint { label: string; expectedMinor: number; basis: string; }
export interface IntakeResult {
  customerName: string; customerEmail: string; currency: Currency; dueDate: string;
  items: { description: string; quantity: number; unitPriceMinor: number }[];
  confidence: Record<string, number>; rawExcerpt: string; mode: "mock" | "llm";
}
export interface AgentUsage { agentName: string; actions: number; approvalsRequested: number; lastActive: string | null; }

export interface Services {
  getOrganization(orgId: string): Organization;
  updateOrganization(ctx: ActorContext, patch: Partial<Organization>): Organization;
  listCustomers(ctx: ActorContext, search?: string): CustomerWithStats[];
  getCustomer(ctx: ActorContext, id: string): CustomerWithStats | null;
  createCustomer(ctx: ActorContext, input: { name: string; email: string; company?: string; country?: string; notes?: string }): Customer;
  listInvoices(ctx: ActorContext, filter?: ListInvoicesFilter): { invoices: InvoiceWithItems[]; total: number };
  getInvoice(ctx: ActorContext, id: string): InvoiceWithItems | null;
  getInvoiceByToken(token: string): InvoiceWithItems | null;
  createInvoice(ctx: ActorContext, input: CreateInvoiceInput): InvoiceWithItems;
  updateDraftInvoice(ctx: ActorContext, id: string, patch: Partial<CreateInvoiceInput>): InvoiceWithItems;
  duplicateInvoice(ctx: ActorContext, id: string): InvoiceWithItems;
  createCreditNote(ctx: ActorContext, id: string): InvoiceWithItems;
  sendInvoice(ctx: ActorContext, id: string): { invoice: InvoiceWithItems; delivery: "sent" | "simulated" };
  voidInvoice(ctx: ActorContext, id: string): InvoiceWithItems;
  markPaid(ctx: ActorContext, id: string): InvoiceWithItems;
  recordPayment(ctx: ActorContext, invoiceId: string, amountMinor: number, method?: string, note?: string): Payment;
  listPayments(ctx: ActorContext, invoiceId?: string): Payment[];
  listApprovals(ctx: ActorContext, status?: Approval["status"] | "all"): Approval[];
  decideApproval(ctx: ActorContext, id: string, decision: "approved" | "rejected", opts?: { reason?: string; edits?: Record<string, unknown> }): Approval;
  listAudit(ctx: ActorContext, filter?: { actorType?: "human" | "agent" | "all"; search?: string; page?: number; pageSize?: number }): { entries: AuditEntry[]; total: number };
  verifyAuditChain(ctx: ActorContext): { ok: boolean; checked: number; brokenAtId?: string };
  listApiKeys(ctx: ActorContext): Omit<ApiKey, "keyHash">[];
  createApiKey(ctx: ActorContext, input: { name: string; scopes: Scope[]; dailyActionBudget?: number; expiresAt?: string | null }): { apiKey: Omit<ApiKey, "keyHash">; rawKey: string };
  revokeApiKey(ctx: ActorContext, id: string): void;
  setApiKeyPaused(ctx: ActorContext, id: string, paused: boolean): void;
  setKillSwitch(ctx: ActorContext, suspended: boolean): Organization;
  listPolicies(ctx: ActorContext): Policy[];
  upsertPolicy(ctx: ActorContext, policy: Omit<Policy, "organizationId">): Policy;
  dashboardSummary(ctx: ActorContext): DashboardSummary;
  forecast(ctx: ActorContext): { next30: ForecastPoint[]; next60TotalMinor: number; method: string };
  collections(ctx: ActorContext): { invoice: InvoiceWithItems; tone: "friendly" | "firm" | "final"; drafts: Record<"en" | "ur" | "roman_ur", string> }[];
  parseNlSearch(ctx: ActorContext, query: string): { filter: ListInvoicesFilter; explanation: string; results: InvoiceWithItems[] };
  pasteIntake(ctx: ActorContext, text: string): IntakeResult;
  agentUsage(ctx: ActorContext): AgentUsage[];
  webhookDeliveries(ctx: ActorContext): WebhookDelivery[];
  exportOrgData(ctx: ActorContext, format: "json" | "csv"): string;
  runMcpTool(ctx: ActorContext, name: McpToolName, args: Record<string, unknown>): Promise<ToolResult>;
  toolDefinitions(): { name: McpToolName; title: string; description: string; readOnly: boolean; destructive: boolean }[];
}
