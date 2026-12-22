"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { CURRENCIES, formatMoney, invoiceTotals, type Currency } from "@/lib/contracts";
import { Button, Card, Field, Input, Select, useToast } from "./ui";
import { InvoicePreview } from "./invoice-preview";
import { act } from "./api";

export interface InvoiceFormInitial {
  id?: string; customerId: string; currency: Currency; issueDate: string; dueDate: string;
  items: { description: string; quantity: number; unitPriceMinor: number }[];
  discountMinor: number; taxRateBps: number; notes: string; recurring: "none" | "weekly" | "monthly";
  number: string; status?: string;
}
export function InvoiceForm({ initial, customers, org }: {
  initial: InvoiceFormInitial;
  customers: { id: string; name: string; email: string }[];
  org: { name: string; logoUrl: string | null; accentColor: string; footerMessage: string; template: "minimal" | "classic" | "bold" };
}) {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState(initial);
  const [template, setTemplate] = useState(org.template);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const totals = useMemo(() => invoiceTotals(f.items, f.discountMinor, f.taxRateBps), [f]);
  const customer = customers.find((c) => c.id === f.customerId);
  const set = (patch: Partial<InvoiceFormInitial>) => setF((v) => ({ ...v, ...patch }));
  const setItem = (i: number, patch: Partial<InvoiceFormInitial["items"][number]>) =>
    setF((v) => ({ ...v, items: v.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));

  function terms(days: number) {
    const d = new Date(f.issueDate || new Date().toISOString());
    d.setDate(d.getDate() + days);
    set({ dueDate: d.toISOString().slice(0, 10) });
  }
  async function submit() {
    const e: Record<string, string> = {};
    if (!f.customerId) e.customerId = "Choose a customer";
    if (!f.dueDate) e.dueDate = "Due date is required";
    if (!f.items.length || f.items.some((i) => !i.description.trim())) e.items = "Every line needs a description";
    if (f.items.some((i) => i.quantity <= 0 || i.unitPriceMinor < 0)) e.items = "Quantities must be positive, prices non-negative";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const payload = { customerId: f.customerId, currency: f.currency, issueDate: f.issueDate, dueDate: f.dueDate, items: f.items, discountMinor: f.discountMinor, taxRateBps: f.taxRateBps, notes: f.notes, recurring: f.recurring };
      const r = f.id
        ? await act<{ invoice?: { id: string } }>("update_invoice", { id: f.id, ...payload })
        : await act<{ invoice?: { id: string }; id?: string }>("create_invoice", payload);
      toast("success", f.id ? "Invoice updated" : "Draft invoice created");
      router.push(`/dashboard/invoices/${r.invoice?.id ?? (r as { id?: string }).id ?? f.id ?? ""}`);
      router.refresh();
    } catch (err) { toast("error", err instanceof Error ? err.message : "Could not save invoice"); }
    finally { setBusy(false); }
  }
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Card className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer" error={errors.customerId}>
            <Select value={f.customerId} onChange={(e) => set({ customerId: e.target.value })} aria-label="Customer">
              <option value="">Select customer…</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Currency">
            <Select value={f.currency} onChange={(e) => set({ currency: e.target.value as Currency })} aria-label="Currency">
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Issue date"><Input type="date" value={f.issueDate.slice(0, 10)} onChange={(e) => set({ issueDate: e.target.value })} /></Field>
          <Field label="Due date" error={errors.dueDate}>
            <Input type="date" value={f.dueDate.slice(0, 10)} onChange={(e) => set({ dueDate: e.target.value })} />
            <span className="mt-2 flex gap-1.5">
              {[7, 15, 30].map((d) => <button key={d} type="button" onClick={() => terms(d)} className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-muted hover:text-accent">Net {d}</button>)}
            </span>
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium">Line items</legend>
          {errors.items && <p role="alert" className="mb-2 text-xs text-[var(--bad)]">{errors.items}</p>}
          <div className="space-y-2">
            {f.items.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_64px_110px_36px] items-center gap-2">
                <Input aria-label={`Item ${i + 1} description`} placeholder="Description" value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} />
                <Input aria-label={`Item ${i + 1} quantity`} type="number" min="0" step="any" value={it.quantity} onChange={(e) => setItem(i, { quantity: Number(e.target.value) })} />
                <Input aria-label={`Item ${i + 1} unit price`} type="number" min="0" step="any" value={it.unitPriceMinor / 100}
                  onChange={(e) => setItem(i, { unitPriceMinor: Math.round(Number(e.target.value) * 100) })} />
                <button type="button" aria-label={`Remove item ${i + 1}`} className="rounded-xl p-2 text-muted hover:bg-[var(--bad-bg)] hover:text-[var(--bad)]"
                  onClick={() => set({ items: f.items.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => set({ items: [...f.items, { description: "", quantity: 1, unitPriceMinor: 0 }] })}>
            <Plus className="h-4 w-4" />Add line item</Button>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Discount (${f.currency})`}><Input type="number" min="0" step="any" value={f.discountMinor / 100} onChange={(e) => set({ discountMinor: Math.round(Number(e.target.value) * 100) })} /></Field>
          <Field label="Tax rate %"><Input type="number" min="0" step="any" value={f.taxRateBps / 100} onChange={(e) => set({ taxRateBps: Math.round(Number(e.target.value) * 100) })} /></Field>
          <Field label="Recurring">
            <Select value={f.recurring} onChange={(e) => set({ recurring: e.target.value as InvoiceFormInitial["recurring"] })} aria-label="Recurring">
              <option value="none">One-off</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
            </Select>
          </Field>
        </div>
        <Field label="Notes"><textarea rows={3} value={f.notes} onChange={(e) => set({ notes: e.target.value })}
          className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" placeholder="Payment instructions, thanks, terms…" /></Field>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-muted">Total <span className="tnum text-lg font-bold text-ink">{formatMoney(totals.totalMinor, f.currency)}</span></p>
          <Button onClick={submit} disabled={busy}>{busy ? "Saving…" : f.id ? "Save changes" : "Create draft"}</Button>
        </div>
      </Card>
      <div className="xl:sticky xl:top-28">
        <div className="mb-3 flex items-center gap-2" role="tablist" aria-label="Invoice template">
          {(["minimal", "classic", "bold"] as const).map((tp) => (
            <button key={tp} role="tab" aria-selected={template === tp} onClick={() => setTemplate(tp)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium capitalize ${template === tp ? "grad text-white" : "border border-line bg-surface text-muted"}`}>{tp}</button>
          ))}
          <span className="ms-auto text-xs text-muted">Live preview</span>
        </div>
        <InvoicePreview d={{
          orgName: org.name, logoUrl: org.logoUrl, accent: org.accentColor, footer: org.footerMessage, template,
          number: f.number, status: f.status, currency: f.currency,
          customerName: customer?.name ?? "", customerEmail: customer?.email,
          issueDate: f.issueDate, dueDate: f.dueDate, notes: f.notes,
          items: f.items, discountMinor: f.discountMinor, taxRateBps: f.taxRateBps,
        }} />
      </div>
    </div>
  );
}
