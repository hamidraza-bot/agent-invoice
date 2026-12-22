import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { formatMoney } from "@/lib/contracts";
import { fmtDate, safe } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHead, ViaAgent } from "@/components/ui";

export const metadata = { title: "Customer" };
export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = safe(() => services.getCustomer(HUMAN_CTX, id), null);
  if (!c) notFound();
  const org = safe(() => services.getOrganization(HUMAN_CTX.organizationId), null);
  const cur = org?.currency ?? "PKR";
  const { invoices } = safe(() => services.listInvoices(HUMAN_CTX, { customerId: id, pageSize: 100 }), { invoices: [], total: 0 });
  return (
    <>
      <PageHead title={c.name} sub={`${c.company ? `${c.company} · ` : ""}${c.email}${c.country ? ` · ${c.country}` : ""} · customer since ${fmtDate(c.createdAt)}`}
        action={c.emailVerified ? <Badge tone="approved"><BadgeCheck className="h-3.5 w-3.5" />Email verified</Badge> : <Badge tone="pending">Email unverified</Badge>} />
      <div className="grid gap-4 sm:grid-cols-3">
        {[["Lifetime value", formatMoney(c.lifetimeMinor, cur)], ["Outstanding", formatMoney(c.outstandingMinor, cur)], ["Invoices", String(c.invoiceCount)]].map(([l, v]) => (
          <Card key={l}><p className="text-[13px] font-medium text-muted">{l}</p><p className="tnum mt-1.5 text-2xl font-bold">{v}</p></Card>
        ))}
      </div>
      {c.notes && <Card className="mt-5"><h2 className="font-semibold">Notes</h2><p className="mt-2 whitespace-pre-wrap text-sm text-muted">{c.notes}</p></Card>}
      <Card className="mt-5">
        <h2 className="mb-2 font-semibold">Invoice history</h2>
        {invoices.length === 0
          ? <EmptyState title="No invoices for this customer yet" action={<Link href="/dashboard/invoices/new" className="grad rounded-xl px-4 py-2 text-sm font-semibold text-white">Create invoice</Link>} />
          : <ul className="divide-y divide-line">{invoices.map((i) => (
            <li key={i.id}><Link href={`/dashboard/invoices/${i.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:text-accent">
              <span className="font-semibold">{i.number}</span>
              <Badge tone={i.status}>{i.status}</Badge>
              {i.createdBy === "agent" && <ViaAgent name={i.createdByName} />}
              <span className="text-[13px] text-muted">due {fmtDate(i.dueDate)}</span>
              <span className="tnum ms-auto font-semibold">{formatMoney(i.totalMinor, i.currency)}</span>
            </Link></li>))}</ul>}
      </Card>
    </>
  );
}
