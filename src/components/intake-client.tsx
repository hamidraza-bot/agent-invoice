"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Sparkles } from "lucide-react";
import { CURRENCIES, formatMoney, type Currency } from "@/lib/contracts";
import type { IntakeResult } from "@/lib/contracts/services";
import { Badge, Button, Card, Field, Input, Select, useToast } from "./ui";
import { act } from "./api";

function Confidence({ label, value }: { label: string; value: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="flex items-center gap-3 text-[13px]">
      <span className="w-28 shrink-0 text-muted">{label}</span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${label} confidence ${pct}%`}>
        <span className={`block h-full rounded-full ${pct >= 80 ? "bg-[var(--good)]" : pct >= 50 ? "bg-[var(--warn)]" : "bg-[var(--bad)]"}`} style={{ width: `${pct}%` }} />
      </span>
      <span className="tnum w-10 text-right font-medium">{pct}%</span>
    </div>
  );
}
export function IntakeClient({ customers }: { customers: { id: string; name: string }[] }) {
  const router = useRouter();
  const toast = useToast();
  const [text, setText] = useState("");
  const [result, setResult] = useState<IntakeResult | null>(null);
  const [busy, setBusy] = useState("");
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  async function extract() {
    setBusy("extract");
    try {
      const r = await act<{ result?: IntakeResult } & Partial<IntakeResult>>("intake", { text });
      setResult((r.result ?? r) as IntakeResult);
      toast("success", "Extracted — review every field before creating the draft");
    } catch (e) { toast("error", e instanceof Error ? e.message : "Extraction failed"); }
    finally { setBusy(""); }
  }
  async function createDraft() {
    if (!result) return;
    setBusy("create");
    try {
      let cid = customerId;
      const match = customers.find((c) => c.name.toLowerCase() === result.customerName.toLowerCase());
      if (match) cid = match.id;
      else if (!cid) {
        const c = await act<{ customer?: { id: string }; id?: string }>("create_customer",
          { name: result.customerName || "New customer", email: result.customerEmail || "unknown@example.com" });
        cid = c.customer?.id ?? c.id ?? "";
      }
      const r = await act<{ invoice?: { id: string }; id?: string }>("create_invoice", {
        customerId: cid, currency: result.currency, dueDate: result.dueDate, items: result.items,
        notes: `Created from paste intake (${result.mode} extraction, human-reviewed).`,
      });
      toast("success", "Draft invoice created from intake");
      router.push((r.invoice?.id ?? r.id) ? `/dashboard/invoices/${r.invoice?.id ?? r.id}` : "/dashboard/invoices");
      router.refresh();
    } catch (e) { toast("error", e instanceof Error ? e.message : "Could not create draft"); }
    finally { setBusy(""); }
  }
  const setR = (patch: Partial<IntakeResult>) => setResult((v) => (v ? { ...v, ...patch } : v));
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card>
        <h2 className="font-semibold">Paste anything</h2>
        <p className="mt-1 text-sm text-muted">A WhatsApp thread, an email, meeting notes — extraction proposes a draft; <strong>you</strong> review and confirm. Nothing is created automatically.</p>
        <label className="mt-4 block">
          <span className="sr-only">Text to extract an invoice from</span>
          <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={"e.g. Assalam o alaikum, Acme Studio ke liye landing page PKR 85,000, due 28 Dec. Email billing@acme.example"}
            className="w-full rounded-2xl border border-line bg-surface px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={!text.trim() || busy === "extract"} onClick={extract}><Sparkles className="h-4 w-4" />{busy === "extract" ? "Extracting…" : "Extract invoice"}</Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-medium hover:bg-surface2">
            <FileUp className="h-4 w-4" />Load text file
            <input type="file" accept=".txt,.md,.eml,text/plain" className="sr-only" aria-label="Load text file"
              onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
          </label>
        </div>
      </Card>
      <Card>
        <h2 className="flex items-center gap-2 font-semibold">Review extracted draft
          {result && <Badge tone={result.mode === "llm" ? "agent" : "pending"}>{result.mode === "llm" ? "LLM extraction" : "Mock extraction (labelled)"}</Badge>}</h2>
        {!result
          ? <p className="py-14 text-center text-sm text-muted">Extracted fields with per-field confidence will appear here for your review.</p>
          : <div className="mt-4 space-y-4">
            <div className="space-y-2">
              {Object.entries(result.confidence ?? {}).map(([k, v]) => <Confidence key={k} label={k} value={v} />)}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Customer name"><Input value={result.customerName} onChange={(e) => setR({ customerName: e.target.value })} /></Field>
              <Field label="Customer email"><Input value={result.customerEmail} onChange={(e) => setR({ customerEmail: e.target.value })} /></Field>
              <Field label="Currency"><Select value={result.currency} onChange={(e) => setR({ currency: e.target.value as Currency })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Due date"><Input type="date" value={result.dueDate.slice(0, 10)} onChange={(e) => setR({ dueDate: e.target.value })} /></Field>
            </div>
            <ul className="divide-y divide-line rounded-2xl border border-line px-4">
              {result.items.map((it, i) => (
                <li key={i} className="flex items-center gap-3 py-2.5 text-sm">
                  <Input aria-label={`Extracted item ${i + 1}`} value={it.description} className="flex-1"
                    onChange={(e) => setR({ items: result.items.map((x, j) => j === i ? { ...x, description: e.target.value } : x) })} />
                  <span className="tnum shrink-0 text-muted">×{it.quantity}</span>
                  <span className="tnum shrink-0 font-medium">{formatMoney(it.unitPriceMinor, result.currency)}</span>
                </li>
              ))}
            </ul>
            <Field label="Attach to existing customer (or leave to create from extracted name)">
              <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">Create / match by extracted name</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            {result.rawExcerpt && <p className="rounded-xl bg-surface2 px-3.5 py-2.5 text-[13px] text-muted">Source excerpt: “{result.rawExcerpt.slice(0, 220)}”</p>}
            <Button disabled={busy === "create"} onClick={createDraft}>{busy === "create" ? "Creating…" : "Create draft invoice"}</Button>
          </div>}
      </Card>
    </div>
  );
}
