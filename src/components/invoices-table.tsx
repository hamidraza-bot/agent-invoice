"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { formatMoney, type Currency } from "@/lib/contracts";
import { fmtDate } from "@/lib/utils";
import { Badge, Button, EmptyState, ViaAgent, useToast } from "./ui";
import { act } from "./api";

export interface InvoiceRow {
  id: string; number: string; customerName: string; status: string; currency: Currency;
  totalMinor: number; amountPaidMinor: number; dueDate: string; createdBy: string; createdByName: string;
}
export function InvoicesTable({ rows }: { rows: InvoiceRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  async function bulk(action: "mark_paid" | "send_invoice") {
    setBusy(true);
    let ok = 0, fail = 0;
    for (const id of selected) {
      try { await act(action, { id }); ok++; } catch { fail++; }
    }
    toast(fail ? "error" : "success", `${action === "mark_paid" ? "Marked paid" : "Sent"}: ${ok}${fail ? ` · failed: ${fail}` : ""}`);
    setSelected(new Set()); setBusy(false); router.refresh();
  }
  if (!rows.length) return <EmptyState icon={<FileText className="h-6 w-6" />} title="No invoices match" body="Try a different filter — or ask Claude to draft one, then approve it here."
    action={<Link href="/dashboard/invoices/new" className="grad rounded-xl px-4 py-2 text-sm font-semibold text-white">Create invoice</Link>} />;
  return (
    <div>
      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface2/70 px-4 py-2.5 text-sm" role="region" aria-label="Bulk actions">
          <span className="font-medium">{selected.size} selected</span>
          <Button size="sm" disabled={busy} onClick={() => bulk("mark_paid")}>Bulk mark paid</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => bulk("send_invoice")}>Bulk send</Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
            <th className="py-3 pe-2"><input type="checkbox" aria-label="Select all invoices" checked={selected.size === rows.length}
              onChange={(e) => setSelected(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())} /></th>
            <th className="py-3 font-medium">Invoice</th><th className="py-3 font-medium">Customer</th>
            <th className="py-3 font-medium">Status</th><th className="py-3 font-medium">Due</th>
            <th className="py-3 text-right font-medium">Total</th><th className="py-3 text-right font-medium">Balance</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line/60 transition hover:bg-surface2/50">
                <td className="py-3 pe-2"><input type="checkbox" aria-label={`Select ${r.number}`} checked={selected.has(r.id)} onChange={() => toggle(r.id)} /></td>
                <td className="py-3"><Link href={`/dashboard/invoices/${r.id}`} className="font-semibold hover:text-accent">{r.number}</Link>
                  {r.createdBy === "agent" && <span className="ms-2"><ViaAgent name={r.createdByName} /></span>}</td>
                <td className="py-3 text-muted">{r.customerName}</td>
                <td className="py-3"><Badge tone={r.status}>{r.status}</Badge></td>
                <td className="tnum py-3 text-muted">{fmtDate(r.dueDate)}</td>
                <td className="tnum py-3 text-right font-medium">{formatMoney(r.totalMinor, r.currency)}</td>
                <td className="tnum py-3 text-right text-muted">{formatMoney(Math.max(0, r.totalMinor - r.amountPaidMinor), r.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
