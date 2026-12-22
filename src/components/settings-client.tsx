"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Plus, Trash2, Upload } from "lucide-react";
import { CURRENCIES, type Currency, type Organization, type Policy } from "@/lib/contracts";
import { Badge, Button, Card, EmptyState, Field, Input, Select, useToast } from "./ui";
import { act } from "./api";
import { InvoicePreview } from "./invoice-preview";
import { fmtDateTime } from "@/lib/utils";

const POLICY_KINDS: { kind: Policy["kind"]; label: string; hint: string; needs: "money" | "value" | "agent" | "none" }[] = [
  { kind: "auto_approve_payment_under", label: "Auto-approve payments under…", hint: "Agent-recorded payments below this amount skip approval.", needs: "money" },
  { kind: "approval_required_above", label: "Approval required above…", hint: "Anything above this amount always waits for you.", needs: "money" },
  { kind: "agent_never_void", label: "Agent may never void", hint: "Name an agent that can never void an invoice.", needs: "agent" },
  { kind: "max_agent_actions_per_hour", label: "Max agent actions / hour", hint: "Rate ceiling across all agents.", needs: "value" },
  { kind: "block_unverified_email_send", label: "Block send to unverified email", hint: "Invoices can't be sent until the customer email is verified.", needs: "none" },
  { kind: "late_fee_percent", label: "Late fee %", hint: "Percent added to overdue balances.", needs: "value" },
];
export function SettingsClient({ org, policies, deliveries }: {
  org: Organization; policies: Policy[];
  deliveries: { id: string; event: string; status: string; createdAt: string; detail: string }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState(org);
  const [busy, setBusy] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const [newPolicy, setNewPolicy] = useState<{ kind: Policy["kind"]; value: number; agentName: string }>(
    { kind: "approval_required_above", value: 50000, agentName: "" });
  const set = (patch: Partial<Organization>) => setF((v) => ({ ...v, ...patch }));

  async function run(action: string, payload: Record<string, unknown>, ok: string) {
    setBusy(action);
    try { const r = await act<Record<string, unknown>>(action, payload); toast("success", ok); router.refresh(); return r; }
    catch (e) { toast("error", e instanceof Error ? e.message : "Action failed"); return null; }
    finally { setBusy(""); }
  }
  function onLogo(file: File | undefined) {
    if (!file) return;
    if (file.size > 512_000) return toast("error", "Logo must be under 512 KB");
    const reader = new FileReader();
    reader.onload = () => set({ logoUrl: String(reader.result) });
    reader.readAsDataURL(file);
  }
  async function exportData(format: "csv" | "json") {
    setBusy("export");
    try {
      const r = await act<{ data?: string; content?: string }>("export", { format });
      const text = r.data ?? r.content ?? "";
      const url = URL.createObjectURL(new Blob([text], { type: format === "csv" ? "text/csv" : "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = `agentinvoice-export.${format}`; a.click();
      URL.revokeObjectURL(url);
      toast("success", `Exported ${format.toUpperCase()}`);
    } catch (e) { toast("error", e instanceof Error ? e.message : "Export failed"); }
    finally { setBusy(""); }
  }
  const kindMeta = POLICY_KINDS.find((k) => k.kind === newPolicy.kind)!;
  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="font-semibold">Organization profile</h2>
          <Field label="Business name"><Input value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <div className="flex items-center gap-4">
            {f.logoUrl
              // eslint-disable-next-line @next/next/no-img-element -- data-URL logo preview
              ? <img src={f.logoUrl} alt="Logo preview" className="h-12 max-w-32 rounded-xl border border-line object-contain p-1" />
              : <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface2 text-muted"><Upload className="h-5 w-5" /></span>}
            <label className="cursor-pointer rounded-xl border border-line px-3.5 py-2 text-sm font-medium hover:bg-surface2">
              Upload logo
              <input type="file" accept="image/*" className="sr-only" aria-label="Upload logo" onChange={(e) => onLogo(e.target.files?.[0])} />
            </label>
            {f.logoUrl && <button className="text-sm text-[var(--bad)]" onClick={() => set({ logoUrl: null })}>Remove</button>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Default currency"><Select value={f.currency} onChange={(e) => set({ currency: e.target.value as Currency })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Default tax %"><Input type="number" min="0" step="any" value={f.taxRateBps / 100} onChange={(e) => set({ taxRateBps: Math.round(Number(e.target.value) * 100) })} /></Field>
            <Field label="Invoice prefix"><Input value={f.invoicePrefix} onChange={(e) => set({ invoicePrefix: e.target.value })} /></Field>
            <Field label="Next invoice number"><Input type="number" min="1" value={f.nextInvoiceSeq} onChange={(e) => set({ nextInvoiceSeq: Number(e.target.value) })} /></Field>
            <Field label="Template"><Select value={f.template} onChange={(e) => set({ template: e.target.value as Organization["template"] })}>
              <option value="minimal">Minimal</option><option value="classic">Classic</option><option value="bold">Bold</option></Select></Field>
            <Field label="Accent color">
              <span className="flex items-center gap-2">
                <input type="color" aria-label="Accent color picker" value={f.accentColor} onChange={(e) => set({ accentColor: e.target.value })} className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-surface" />
                <Input value={f.accentColor} onChange={(e) => set({ accentColor: e.target.value })} aria-label="Accent color hex" />
              </span>
            </Field>
          </div>
          <Field label="Invoice footer message"><Input value={f.footerMessage} onChange={(e) => set({ footerMessage: e.target.value })} placeholder="Thank you for your business." /></Field>
          <Button disabled={busy === "update_org"} onClick={() => run("update_org", { name: f.name, currency: f.currency, taxRateBps: f.taxRateBps, invoicePrefix: f.invoicePrefix, logoUrl: f.logoUrl, accentColor: f.accentColor, footerMessage: f.footerMessage, template: f.template }, "Organization saved")}>Save organization</Button>
        </Card>
        <div>
          <p className="mb-3 text-sm font-medium text-muted">Invoice preview ({f.template})</p>
          <InvoicePreview d={{
            orgName: f.name, logoUrl: f.logoUrl, accent: f.accentColor, footer: f.footerMessage, template: f.template,
            number: `${f.invoicePrefix}-2026-${String(f.nextInvoiceSeq).padStart(4, "0")}`,
            currency: f.currency, customerName: "Acme Studio", customerEmail: "billing@acme.example",
            issueDate: "2026-12-22", dueDate: "2027-01-05",
            items: [{ description: "Landing page design", quantity: 1, unitPriceMinor: 8500000 }],
            discountMinor: 0, taxRateBps: f.taxRateBps,
          }} />
        </div>
      </div>

      {/* Policies */}
      <Card>
        <h2 className="font-semibold">Governance policies</h2>
        <p className="mt-1 text-sm text-muted">Rules the policy engine enforces on every agent action — before anything happens.</p>
        {policies.length === 0
          ? <EmptyState title="No policies yet" body="Add your first rule below — e.g. approval required above PKR 50,000." />
          : <ul className="mt-4 divide-y divide-line">{policies.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{p.name}</p>
                <p className="text-[13px] text-muted">{POLICY_KINDS.find((k) => k.kind === p.kind)?.label ?? p.kind}
                  {p.currency ? ` · ${(p.value / 100).toLocaleString()} ${p.currency}` : p.kind !== "block_unverified_email_send" && p.kind !== "agent_never_void" ? ` · ${p.value}` : ""}
                  {p.agentName ? ` · ${p.agentName}` : ""}</p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={p.enabled} aria-label={`Enable ${p.name}`}
                  onChange={(e) => run("upsert_policy", { ...p, enabled: e.target.checked }, e.target.checked ? "Policy enabled" : "Policy disabled")} />
                {p.enabled ? "On" : "Off"}
              </label>
            </li>))}</ul>}
        <div className="mt-5 grid items-end gap-3 rounded-2xl border border-line bg-surface2/50 p-4 sm:grid-cols-[1fr_160px_auto]">
          <Field label="New policy" hint={kindMeta.hint}>
            <Select value={newPolicy.kind} onChange={(e) => setNewPolicy({ ...newPolicy, kind: e.target.value as Policy["kind"] })}>
              {POLICY_KINDS.map((k) => <option key={k.kind} value={k.kind}>{k.label}</option>)}
            </Select>
          </Field>
          {kindMeta.needs === "agent"
            ? <Field label="Agent name"><Input value={newPolicy.agentName} onChange={(e) => setNewPolicy({ ...newPolicy, agentName: e.target.value })} placeholder="Claude" /></Field>
            : kindMeta.needs === "none"
              ? <p className="pb-2.5 text-sm text-muted">Boolean rule — no value needed.</p>
              : <Field label={kindMeta.needs === "money" ? `Amount (${f.currency})` : "Value"}>
                <Input type="number" min="0" step="any" value={newPolicy.value} onChange={(e) => setNewPolicy({ ...newPolicy, value: Number(e.target.value) })} /></Field>}
          <Button disabled={busy === "upsert_policy"} onClick={() => run("upsert_policy", {
            id: `pol_${Date.now()}`, name: kindMeta.label, kind: newPolicy.kind, enabled: true,
            value: kindMeta.needs === "money" ? Math.round(newPolicy.value * 100) : newPolicy.value,
            currency: kindMeta.needs === "money" ? f.currency : null,
            agentName: kindMeta.needs === "agent" ? newPolicy.agentName || null : null,
          }, "Policy added")}><Plus className="h-4 w-4" />Add policy</Button>
        </div>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Webhook deliveries</h2>
          <p className="mt-1 text-sm text-muted">Outgoing HMAC-signed events (invoice.sent, payment.recorded, approval.decided…).</p>
          {deliveries.length === 0
            ? <p className="py-6 text-center text-sm text-muted">No deliveries yet. Simulated deliveries are labelled simulated.</p>
            : <ul className="mt-3 divide-y divide-line">{deliveries.slice(0, 12).map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-2.5 py-3 text-sm">
                <Badge tone={d.status === "delivered" ? "approved" : d.status === "failed" ? "rejected" : "pending"}>{d.status}</Badge>
                <code className="font-medium">{d.event}</code>
                <span className="text-[13px] text-muted">{fmtDateTime(d.createdAt)} · {d.detail}</span>
              </li>))}</ul>}
        </Card>
        <div className="space-y-6">
          <Card>
            <h2 className="font-semibold">Export your data</h2>
            <p className="mt-1 text-sm text-muted">Customers, invoices, payments, approvals and audit — yours, anytime.</p>
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" disabled={busy === "export"} onClick={() => exportData("csv")}><Download className="h-4 w-4" />Export CSV</Button>
              <Button variant="secondary" disabled={busy === "export"} onClick={() => exportData("json")}><Download className="h-4 w-4" />Export JSON</Button>
            </div>
          </Card>
          <Card className="border-[var(--bad)]/40">
            <h2 className="font-semibold text-[var(--bad)]">Danger zone</h2>
            <p className="mt-1 text-sm text-muted">Delete this organization and all its data. In demo mode this resets the seeded workspace. Type <strong>DELETE</strong> to confirm.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Input value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} placeholder="Type DELETE" aria-label="Type DELETE to confirm" className="max-w-44" />
              <Button variant="danger" disabled={confirmDelete !== "DELETE" || busy === "delete_account"}
                onClick={() => run("delete_account", {}, "Account deletion requested")}><Trash2 className="h-4 w-4" />Delete account</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
