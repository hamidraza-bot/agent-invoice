"use client";
import { useState } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { Button, useToast } from "./ui";

const SCOPE_LABEL: Record<string, string> = {
  "customers:read": "View your customers",
  "customers:write": "Create and update customers",
  "invoices:read": "View your invoices",
  "invoices:write": "Draft and update invoices (sending still needs your approval)",
  "payments:write": "Record payments (large ones need your approval)",
  "approvals:request": "Request your approval for risky actions",
};
export function ConsentClient({ scopes, clientName, params }: { scopes: string[]; clientName: string; params: Record<string, string> }) {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const [done, setDone] = useState<string | null>(null);
  async function decide(decision: "approve" | "deny") {
    setBusy(decision);
    try {
      const res = await fetch("/api/oauth/consent", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision, scopes, ...params }),
      });
      const data = (await res.json().catch(() => ({}))) as { redirect?: string; redirect_uri?: string; error?: string };
      const target = data.redirect ?? data.redirect_uri;
      if (target) { window.location.href = target; return; }
      if (!res.ok) throw new Error(data.error ?? `Consent failed (${res.status})`);
      setDone(decision === "approve" ? "Approved — you can return to your agent app." : "Denied — no access was granted.");
    } catch (e) { toast("error", e instanceof Error ? e.message : "Consent failed"); }
    finally { setBusy(""); }
  }
  if (done) return <p role="status" className="rounded-2xl bg-[var(--good-bg)] px-5 py-4 text-center font-medium text-[var(--good)]">{done}</p>;
  return (
    <div>
      <ul className="space-y-2.5 text-left">
        {scopes.map((s) => (
          <li key={s} className="flex items-start gap-2.5 rounded-xl border border-line px-4 py-3 text-sm">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--good)]" />
            <span>{SCOPE_LABEL[s] ?? s} <code className="text-xs text-muted">({s})</code></span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-start gap-1.5 text-[13px] text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        {clientName} still cannot send, void or record large payments without your approval. Revoke anytime in Connect AI — or hit the kill switch.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={!!busy} onClick={() => decide("deny")}><X className="h-4 w-4" />Deny</Button>
        <Button disabled={!!busy} onClick={() => decide("approve")}><Check className="h-4 w-4" />Approve</Button>
      </div>
    </div>
  );
}
