/**
 * Seed script. With DATABASE_URL set, inserts the demo org/customer/policy
 * baseline into Postgres via drizzle-orm/neon-http. Without it, prints the
 * production setup steps + the in-memory demo seed summary (demo mode needs
 * no seeding — the store seeds itself deterministically on first use).
 */
import { createHash } from "node:crypto";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log([
      "DATABASE_URL is not set — nothing to seed.",
      "Demo mode: the in-memory store seeds itself (12 customers, 40 invoices,",
      "2 pending approvals, demo API key, default policies) on first request.",
      "",
      "Production path:",
      "  1. Create a Neon/Supabase Postgres database, set DATABASE_URL.",
      "  2. Apply drizzle/0000_init.sql (psql $DATABASE_URL -f drizzle/0000_init.sql)",
      "     or run: npm run db:migrate",
      "  3. Re-run: npm run db:seed",
    ].join("\n"));
    return;
  }
  const { drizzle } = await import("drizzle-orm/neon-http");
  const schema = await import("../src/lib/db/schema");
  const db = drizzle(url, { schema });
  const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
  await db.insert(schema.organizations).values({
    id: "org_demo", name: "FrontFlow Labs", slug: "frontflow-labs", currency: "PKR",
    taxRateBps: 1700, invoicePrefix: "INV", nextInvoiceSeq: 1, accentColor: "#6d28d9",
    footerMessage: "Thank you for your business — FrontFlow Labs", template: "minimal",
  }).onConflictDoNothing();
  await db.insert(schema.users).values({
    id: "user_demo", organizationId: "org_demo", name: "Hamid Raza",
    email: "hamid@frontflow.example", role: "owner",
  }).onConflictDoNothing();
  await db.insert(schema.policies).values([
    { id: "pol_auto_pay", organizationId: "org_demo", name: "Auto-approve agent payments under PKR 50,000", kind: "auto_approve_payment_under", value: 5_000_000, currency: "PKR" },
    { id: "pol_approval_above", organizationId: "org_demo", name: "Approval required above PKR 500,000", kind: "approval_required_above", value: 50_000_000, currency: "PKR" },
    { id: "pol_max_hour", organizationId: "org_demo", name: "Max 20 agent actions/hour", kind: "max_agent_actions_per_hour", value: 20 },
    { id: "pol_unverified", organizationId: "org_demo", name: "Block sending to unverified emails", kind: "block_unverified_email_send", value: 1 },
    { id: "pol_late_fee", organizationId: "org_demo", name: "Late fee 2%", kind: "late_fee_percent", value: 2 },
    { id: "pol_never_void", organizationId: "org_demo", name: "Agents may never void directly", kind: "agent_never_void", value: 1 },
  ]).onConflictDoNothing();
  console.log("Seeded organization, owner and default policies.");
  console.log("Create an API key from the dashboard (Connect to AI) — keys are shown once, stored hashed:", sha256("demo").slice(0, 8) + "…");
}
main().catch((e) => { console.error(e); process.exit(1); });
