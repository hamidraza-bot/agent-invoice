import { NextResponse } from "next/server";
import { getStore } from "@/lib/services/store";
import { rateLimitMode } from "@/lib/server/rate-limit";
import { llmConfigured } from "@/lib/server/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    ok: true, service: "agent-invoice", version: "1.0.0", time: new Date().toISOString(),
    mode: process.env.DATABASE_URL ? "postgres-configured" : "demo-store-ephemeral",
    integrations: {
      email: process.env.RESEND_API_KEY ? "resend" : "simulated",
      stripe: process.env.STRIPE_SECRET_KEY ? "test-mode" : "simulated",
      llm: llmConfigured() ? "configured" : "mock",
      rateLimit: rateLimitMode(),
      githubAuth: process.env.AUTH_GITHUB_ID ? "configured" : "demo-no-login",
      sentry: process.env.SENTRY_DSN ? "configured-no-sdk" : "disabled",
    },
    counts: { organizations: store.organizations.length, invoices: store.invoices.length, auditEntries: store.audit.length },
  });
}
