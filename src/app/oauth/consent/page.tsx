import { Bot } from "lucide-react";
import { MarketingShell } from "@/components/marketing";
import { ConsentClient } from "@/components/consent-client";

export const metadata = { title: "Authorize agent" };
export default async function ConsentPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const scopes = (sp.scope ?? sp.scopes ?? "invoices:read approvals:request").split(/[\s,]+/).filter(Boolean);
  const clientName = sp.client_name ?? sp.client_id ?? "An AI agent";
  const params = Object.fromEntries(Object.entries(sp).filter(([, v]) => v !== undefined)) as Record<string, string>;
  return (
    <MarketingShell>
      <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
        <div className="card p-8 text-center shadow-[var(--shadow-lg)]">
          <span className="grad mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white"><Bot className="h-7 w-7" /></span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">Authorize {clientName}?</h1>
          <p className="mt-2 text-sm text-muted">This agent is asking to work with your AgentInvoice workspace. Review exactly what it can do:</p>
          <div className="mt-6"><ConsentClient scopes={scopes} clientName={clientName} params={params} /></div>
        </div>
      </div>
    </MarketingShell>
  );
}
