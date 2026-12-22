import { formatMoney, invoiceTotals, type Currency } from "@/lib/contracts";
import { fmtDate } from "@/lib/utils";

export interface PreviewData {
  orgName: string; logoUrl?: string | null; accent?: string; footer?: string;
  template: "minimal" | "classic" | "bold";
  number: string; status?: string; currency: Currency;
  customerName: string; customerEmail?: string;
  issueDate: string; dueDate: string; notes?: string;
  items: { description: string; quantity: number; unitPriceMinor: number }[];
  discountMinor: number; taxRateBps: number; amountPaidMinor?: number;
}
/** The 3 branded invoice templates — used in live preview, print route and public page. */
export function InvoicePreview({ d }: { d: PreviewData }) {
  const totals = invoiceTotals(d.items, d.discountMinor, d.taxRateBps);
  const accent = d.accent || "#4f46e5";
  const balance = totals.totalMinor - (d.amountPaidMinor ?? 0);
  const head = d.template === "bold"
    ? "rounded-t-2xl px-7 py-6 text-white" : d.template === "classic" ? "border-b-2 px-7 py-6" : "px-7 pt-7 pb-2";
  return (
    <article className="print-sheet overflow-hidden rounded-2xl border border-line bg-white text-[#14142b] shadow-[var(--shadow)]" aria-label={`Invoice ${d.number}`}>
      <header className={head} style={d.template === "bold" ? { background: `linear-gradient(135deg, ${accent}, #7c3aed)` } : d.template === "classic" ? { borderColor: accent } : undefined}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {d.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- data-URL / user-supplied logo
              <img src={d.logoUrl} alt={`${d.orgName} logo`} className="mb-2 h-10 object-contain" />
            ) : null}
            <p className={`text-xl font-bold tracking-tight ${d.template === "bold" ? "text-white" : ""}`} style={d.template !== "bold" ? { color: accent } : undefined}>{d.orgName}</p>
            <p className={`text-sm ${d.template === "bold" ? "text-white/85" : "text-[#5b5b74]"}`}>Invoice {d.number}{d.status ? ` · ${d.status}` : ""}</p>
          </div>
          <dl className={`text-right text-sm ${d.template === "bold" ? "text-white/90" : "text-[#5b5b74]"}`}>
            <div><dt className="inline font-medium">Issued </dt><dd className="tnum inline">{fmtDate(d.issueDate)}</dd></div>
            <div><dt className="inline font-medium">Due </dt><dd className="tnum inline">{fmtDate(d.dueDate)}</dd></div>
          </dl>
        </div>
      </header>
      <div className="px-7 py-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5b5b74]">Billed to</p>
        <p className="mt-1 font-semibold">{d.customerName || "—"}</p>
        {d.customerEmail && <p className="text-sm text-[#5b5b74]">{d.customerEmail}</p>}
        <table className="mt-6 w-full text-sm">
          <thead><tr className="border-b border-[#e4e4f0] text-left text-xs uppercase tracking-wide text-[#5b5b74]">
            <th className="py-2 font-medium">Description</th><th className="py-2 text-right font-medium">Qty</th>
            <th className="py-2 text-right font-medium">Unit</th><th className="py-2 text-right font-medium">Amount</th></tr></thead>
          <tbody>
            {d.items.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-[#5b5b74]">No line items yet</td></tr>}
            {d.items.map((it, i) => (
              <tr key={i} className="border-b border-[#f1f1f8]">
                <td className="py-2.5 pr-3">{it.description || "—"}</td>
                <td className="tnum py-2.5 text-right">{it.quantity}</td>
                <td className="tnum py-2.5 text-right">{formatMoney(it.unitPriceMinor, d.currency)}</td>
                <td className="tnum py-2.5 text-right font-medium">{formatMoney(Math.round(it.quantity * it.unitPriceMinor), d.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ms-auto mt-5 w-full max-w-64 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-[#5b5b74]">Subtotal</dt><dd className="tnum">{formatMoney(totals.subtotalMinor, d.currency)}</dd></div>
          {d.discountMinor > 0 && <div className="flex justify-between"><dt className="text-[#5b5b74]">Discount</dt><dd className="tnum">−{formatMoney(d.discountMinor, d.currency)}</dd></div>}
          <div className="flex justify-between"><dt className="text-[#5b5b74]">Tax ({(d.taxRateBps / 100).toFixed(d.taxRateBps % 100 ? 2 : 0)}%)</dt><dd className="tnum">{formatMoney(totals.taxMinor, d.currency)}</dd></div>
          <div className="flex justify-between border-t border-[#e4e4f0] pt-2 text-base font-bold"><dt>Total</dt><dd className="tnum" style={{ color: accent }}>{formatMoney(totals.totalMinor, d.currency)}</dd></div>
          {(d.amountPaidMinor ?? 0) > 0 && <>
            <div className="flex justify-between"><dt className="text-[#5b5b74]">Paid</dt><dd className="tnum">{formatMoney(d.amountPaidMinor ?? 0, d.currency)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Balance due</dt><dd className="tnum">{formatMoney(balance, d.currency)}</dd></div>
          </>}
        </dl>
        {d.notes && <p className="mt-6 whitespace-pre-wrap rounded-xl bg-[#f7f7fb] p-4 text-sm text-[#5b5b74]">{d.notes}</p>}
        <footer className="mt-7 border-t border-[#f1f1f8] pt-4 text-center text-[13px] text-[#5b5b74]">
          {d.footer || "Thank you for your business."} · Powered by AgentInvoice
        </footer>
      </div>
    </article>
  );
}
