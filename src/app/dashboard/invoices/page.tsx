import Link from "next/link";
import { Search } from "lucide-react";
import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { INVOICE_STATUSES, type InvoiceStatus } from "@/lib/contracts";
import { safe } from "@/lib/utils";
import { Card, PageHead } from "@/components/ui";
import { InvoicesTable } from "@/components/invoices-table";

export const metadata = { title: "Invoices" };
export default async function InvoicesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const status = (INVOICE_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as InvoiceStatus) : "all";
  const sort = (["newest", "oldest", "amount_desc", "amount_asc", "due"].includes(sp.sort ?? "") ? sp.sort : "newest") as "newest" | "oldest" | "amount_desc" | "amount_asc" | "due";
  const { invoices, total } = safe(
    () => services.listInvoices(HUMAN_CTX, { status, search: sp.search, sort, pageSize: 100 }),
    { invoices: [], total: 0 },
  );
  const tab = (label: string, value: string) => (
    <Link key={value} href={`/dashboard/invoices?status=${value}${sp.search ? `&search=${encodeURIComponent(sp.search)}` : ""}&sort=${sort}`}
      aria-current={status === value ? "page" : undefined}
      className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium capitalize ${status === value ? "grad text-white" : "border border-line bg-surface text-muted hover:text-ink"}`}>{label}</Link>
  );
  return (
    <>
      <PageHead title="Invoices" sub={`${total} invoice${total === 1 ? "" : "s"} · agent-created ones carry a Via Claude badge`}
        action={<Link href="/dashboard/invoices/new" className="grad rounded-xl px-4 py-2 text-sm font-semibold text-white">New invoice</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tab("All", "all")}{INVOICE_STATUSES.map((s) => tab(s, s))}
        <form className="ms-auto flex items-center gap-2" role="search" action="/dashboard/invoices">
          <input type="hidden" name="status" value={status} />
          <label className="relative">
            <span className="sr-only">Search invoices</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input name="search" defaultValue={sp.search ?? ""} placeholder="Search number or customer…"
              className="w-56 rounded-xl border border-line bg-surface py-2 pe-3 ps-9 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" />
          </label>
          <label className="sr-only" htmlFor="sort">Sort invoices</label>
          <select id="sort" name="sort" defaultValue={sort} className="rounded-xl border border-line bg-surface px-3 py-2 text-sm">
            <option value="newest">Newest</option><option value="oldest">Oldest</option>
            <option value="amount_desc">Amount ↓</option><option value="amount_asc">Amount ↑</option><option value="due">Due date</option>
          </select>
          <button className="rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-medium">Apply</button>
        </form>
      </div>
      <Card>
        <InvoicesTable rows={invoices.map((i) => ({
          id: i.id, number: i.number, customerName: i.customer?.name ?? "—", status: i.status, currency: i.currency,
          totalMinor: i.totalMinor, amountPaidMinor: i.amountPaidMinor, dueDate: i.dueDate,
          createdBy: i.createdBy, createdByName: i.createdByName,
        }))} />
      </Card>
    </>
  );
}
