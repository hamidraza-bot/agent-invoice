/**
 * Production Postgres schema (Drizzle). The zero-env demo runs on the seeded
 * in-memory store; set DATABASE_URL (Neon/Supabase) + run migrations + seed
 * for durable multi-instance deployment. Money = integer minor units.
 */
import { pgTable, text, integer, boolean, timestamp, jsonb, index, bigint } from "drizzle-orm/pg-core";

export const organizations = pgTable("organizations", {
  id: text("id").primaryKey(), name: text("name").notNull(), slug: text("slug").notNull().unique(),
  currency: text("currency").notNull().default("PKR"), taxRateBps: integer("tax_rate_bps").notNull().default(1700),
  invoicePrefix: text("invoice_prefix").notNull().default("INV"), nextInvoiceSeq: integer("next_invoice_seq").notNull().default(1),
  logoUrl: text("logo_url"), accentColor: text("accent_color").notNull().default("#6d28d9"),
  footerMessage: text("footer_message").notNull().default(""), template: text("template").notNull().default("minimal"),
  agentsSuspended: boolean("agents_suspended").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const users = pgTable("users", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(), email: text("email").notNull().unique(), role: text("role").notNull().default("owner"),
}, (t) => [index("users_org_idx").on(t.organizationId)]);
export const customers = pgTable("customers", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(), email: text("email").notNull(), company: text("company").notNull().default(""),
  country: text("country").notNull().default(""), notes: text("notes").notNull().default(""),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("customers_org_idx").on(t.organizationId), index("customers_org_email_idx").on(t.organizationId, t.email)]);
export const invoices = pgTable("invoices", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  customerId: text("customer_id").notNull().references(() => customers.id),
  number: text("number").notNull(), status: text("status").notNull().default("draft"),
  currency: text("currency").notNull().default("PKR"), issueDate: text("issue_date").notNull(), dueDate: text("due_date").notNull(),
  subtotalMinor: bigint("subtotal_minor", { mode: "number" }).notNull(), discountMinor: bigint("discount_minor", { mode: "number" }).notNull().default(0),
  taxMinor: bigint("tax_minor", { mode: "number" }).notNull().default(0), totalMinor: bigint("total_minor", { mode: "number" }).notNull(),
  amountPaidMinor: bigint("amount_paid_minor", { mode: "number" }).notNull().default(0),
  notes: text("notes").notNull().default(""), publicToken: text("public_token").notNull().unique(),
  createdBy: text("created_by").notNull(), createdByName: text("created_by_name").notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }), paidAt: timestamp("paid_at", { withTimezone: true }),
  recurring: text("recurring").notNull().default("none"), creditNoteForId: text("credit_note_for_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("invoices_org_status_idx").on(t.organizationId, t.status),
  index("invoices_org_customer_idx").on(t.organizationId, t.customerId),
  index("invoices_org_due_idx").on(t.organizationId, t.dueDate),
  index("invoices_org_number_idx").on(t.organizationId, t.number),
]);
export const invoiceItems = pgTable("invoice_items", {
  id: text("id").primaryKey(), invoiceId: text("invoice_id").notNull().references(() => invoices.id),
  description: text("description").notNull(), quantity: text("quantity").notNull(),
  unitPriceMinor: bigint("unit_price_minor", { mode: "number" }).notNull(),
  amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
}, (t) => [index("invoice_items_invoice_idx").on(t.invoiceId)]);
export const payments = pgTable("payments", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  invoiceId: text("invoice_id").notNull().references(() => invoices.id),
  amountMinor: bigint("amount_minor", { mode: "number" }).notNull(), currency: text("currency").notNull(),
  method: text("method").notNull(), note: text("note").notNull().default(""),
  recordedBy: text("recorded_by").notNull(), recordedByName: text("recorded_by_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("payments_org_idx").on(t.organizationId), index("payments_invoice_idx").on(t.invoiceId)]);
export const apiKeys = pgTable("api_keys", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(), prefix: text("prefix").notNull(), keyHash: text("key_hash").notNull().unique(),
  scopes: jsonb("scopes").notNull(), lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }), paused: boolean("paused").notNull().default(false),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  dailyActionBudget: integer("daily_action_budget").notNull().default(200),
  actionsToday: integer("actions_today").notNull().default(0), actionsDate: text("actions_date").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("api_keys_org_idx").on(t.organizationId)]);
export const approvals = pgTable("approvals", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  action: text("action").notNull(), payload: jsonb("payload").notNull(), summary: text("summary").notNull(),
  status: text("status").notNull().default("pending"), requestedBy: text("requested_by").notNull(),
  decidedBy: text("decided_by"), rejectionReason: text("rejection_reason"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
}, (t) => [index("approvals_org_status_idx").on(t.organizationId, t.status)]);
export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  actorType: text("actor_type").notNull(), actorName: text("actor_name").notNull(),
  action: text("action").notNull(), entity: text("entity").notNull(), entityId: text("entity_id").notNull(),
  metadata: jsonb("metadata").notNull().default({}),
  prevHash: text("prev_hash").notNull(), hash: text("hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("audit_org_created_idx").on(t.organizationId, t.createdAt), index("audit_org_actor_idx").on(t.organizationId, t.actorType)]);
export const policies = pgTable("policies", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(), enabled: boolean("enabled").notNull().default(true), kind: text("kind").notNull(),
  value: bigint("value", { mode: "number" }).notNull(), currency: text("currency"), agentName: text("agent_name"),
}, (t) => [index("policies_org_idx").on(t.organizationId)]);
export const webhookEndpoints = pgTable("webhook_endpoints", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull().references(() => organizations.id),
  url: text("url").notNull(), secretHash: text("secret_hash").notNull(), events: jsonb("events").notNull(),
});
export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: text("id").primaryKey(), organizationId: text("organization_id").notNull(),
  endpointId: text("endpoint_id").notNull(), event: text("event").notNull(), status: text("status").notNull(),
  detail: text("detail").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("webhook_deliveries_org_idx").on(t.organizationId, t.createdAt)]);
export const oauthClients = pgTable("oauth_clients", {
  clientId: text("client_id").primaryKey(), clientName: text("client_name").notNull(),
  redirectUris: jsonb("redirect_uris").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const oauthCodes = pgTable("oauth_codes", {
  codeHash: text("code_hash").primaryKey(), clientId: text("client_id").notNull(),
  organizationId: text("organization_id").notNull(), redirectUri: text("redirect_uri").notNull(),
  codeChallenge: text("code_challenge").notNull(), scopes: jsonb("scopes").notNull(), resource: text("resource"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), used: boolean("used").notNull().default(false),
});
export const oauthTokens = pgTable("oauth_tokens", {
  tokenHash: text("token_hash").primaryKey(), clientId: text("client_id").notNull(),
  organizationId: text("organization_id").notNull(), scopes: jsonb("scopes").notNull(), resource: text("resource"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const idempotencyKeys = pgTable("idempotency_keys", {
  key: text("key").primaryKey(), organizationId: text("organization_id").notNull(),
  tool: text("tool").notNull(), result: jsonb("result").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
