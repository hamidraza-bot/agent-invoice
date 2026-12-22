import Link from "next/link";
import { notFound } from "next/navigation";
import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { formatMoney } from "@/lib/contracts";
import { fmtDate, fmtDateTime, safe } from "@/lib/utils";
import { Badge, Card, PageHead, ViaAgent } from "@/components/ui";
import { InvoiceForm } from "@/components/invoice-form";
import { InvoiceActions } from "@/components/invoice-actions";
import { InvoicePreview } from "@/components/invoice-preview";

export const metadata = { title: "Invoice" };
export default async function InvoiceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = safe(() => services.getInvoice(HUMAN_CTX, id), null);
  if (!inv) notFound();
  const org = safe(() => services.getOrganization(HUMAN_CTX.organizationId), null);
  const customers = safe(() => services.listCustomers(HUMAN_CTX), []);
  const payments = safe(() => services.listPayments(HUMAN_CTX, id), []);
  const orgProps = { name: org?.name ?? "Your business", logoUrl: org?.logoUrl ?? null, accentColor: org?.accentColor ?? "#4f46e5", footerMessage: org?.footerMessage ?? "", template: org?.template ?? "minimal" as const };
  return (
    <>
      <PageHead
        title={inv.number}
        sub={`${inv.customer?.name ?? "Customer"} · issued ${fmtDate(inv.issueDate)} · due ${fmtDate(inv.dueDate)}${inv.creditNoteForId ? " · credit note" : ""}${inv.recurring !== "none" ? ` · recurring ${inv.recurring}` : ""}`}
        action={<span className="flex items-center gap-2"><Badge tone={inv.status}>{inv.status}</Badge>{inv.createdBy === "agent" && <ViaAgent name={inv.createdByName} />}</span>} />
      <div className="mb-6">
        <InvoiceActions id={inv.id} status={inv.status} publicToken={inv.publicToken} balanceMinor={Math.max(0, inv.totalMinor - inv.amountPaidMinor)} />
      </div>
      {inv.status === "draft" ? (
        <InvoiceForm customers={customers.map((c) => ({ id: c.id, name: c.name, email: c.email }))} org={orgProps}
          initial={{
            id: inv.id, customerId: inv.customerId, currency: inv.currency, issueDate: inv.issueDate, dueDate: inv.dueDate,
            items: inv.items.map((i) => ({ description: i.description, quantity: i.quantity, unitPriceMinor: i.unitPriceMinor })),
            discountMinor: inv.discountMinor,
            taxRateBps: inv.subtotalMinor - inv.discountMinor > 0 ? Math.round((inv.taxMinor / Math.max(1, inv.subtotalMinor - inv.discountMinor)) * 10000) : (org?.taxRateBps ?? 0),
            notes: inv.notes, recurring: inv.recurring, number: inv.number, status: inv.status,
          }} />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
          <InvoicePreview d={{
            orgName: orgProps.name, logoUrl: orgProps.logoUrl, accent: orgProps.accentColor, footer: orgProps.footerMessage,
            template: orgProps.template, number: inv.number, status: inv.status, currency: inv.currency,
            customerName: inv.customer?.name ?? "—", customerEmail: inv.customer?.email,
            issueDate: inv.issueDate, dueDate: inv.dueDate, notes: inv.notes,
            items: inv.items, discountMinor: inv.discountMinor,
            taxRateBps: inv.subtotalMinor - inv.discountMinor > 0 ? Math.round((inv.taxMinor / Math.max(1, inv.subtotalMinor - inv.discountMinor)) * 10000) : 0,
            amountPaidMinor: inv.amountPaidMinor,
          }} />
          <Card>
            <h2 className="font-semibold">Payments</h2>
            {payments.length === 0
              ? <p className="mt-3 text-sm text-muted">No payments recorded yet. Balance due: <span className="tnum font-semibold text-ink">{formatMoney(Math.max(0, inv.totalMinor - inv.amountPaidMinor), inv.currency)}</span></p>
              : <ul className="mt-3 divide-y divide-line">{payments.map((p) => (
                <li key={p.id} className="py-3 text-sm">
                  <span className="tnum font-semibold">{formatMoney(p.amountMinor, p.currency)}</span>
                  <span className="text-muted"> · {p.method} · {fmtDateTime(p.createdAt)}</span>
                  <span className="block text-[13px] text-muted">by {p.recordedByName}{p.note ? ` — ${p.note}` : ""}</span>
                </li>))}</ul>}
            <p className="mt-4 text-[13px] text-muted">
              Public link: <Link className="font-medium text-accent" href={`/i/${inv.publicToken}`}>/i/{inv.publicToken.slice(0, 18)}…</Link>
              {inv.sentAt && <><br />Sent {fmtDateTime(inv.sentAt)}</>}
              {inv.paidAt && <><br />Paid {fmtDateTime(inv.paidAt)}</>}
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
