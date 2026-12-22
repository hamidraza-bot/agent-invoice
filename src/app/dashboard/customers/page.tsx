import { Suspense } from "react";
import Link from "next/link";
import { BadgeCheck, Search, Users } from "lucide-react";
import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { formatMoney } from "@/lib/contracts";
import { safe } from "@/lib/utils";
import { Card, EmptyState, PageHead } from "@/components/ui";
import { CustomerCreate } from "@/components/customer-create";

export const metadata = { title: "Customers" };
export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const org = safe(() => services.getOrganization(HUMAN_CTX.organizationId), null);
  const customers = safe(() => services.listCustomers(HUMAN_CTX, sp.search), []);
  return (
    <>
      <PageHead title="Customers" sub={`${customers.length} customer${customers.length === 1 ? "" : "s"} · lifetime value & outstanding at a glance`}
        action={<Suspense><CustomerCreate /></Suspense>} />
      <form role="search" action="/dashboard/customers" className="mb-4">
        <label className="relative block max-w-sm">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input name="search" defaultValue={sp.search ?? ""} placeholder="Search name, company, email…"
            className="w-full rounded-xl border border-line bg-surface py-2.5 pe-3 ps-9 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" />
        </label>
      </form>
      <Card>
        {customers.length === 0
          ? <EmptyState icon={<Users className="h-6 w-6" />} title="No customers yet" body="Add one manually, or let Claude create customers over MCP (create_customer)." />
          : <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="py-3 font-medium">Customer</th><th className="py-3 font-medium">Country</th>
              <th className="py-3 text-right font-medium">Invoices</th><th className="py-3 text-right font-medium">Lifetime value</th>
              <th className="py-3 text-right font-medium">Outstanding</th></tr></thead>
            <tbody>{customers.map((c) => (
              <tr key={c.id} className="border-b border-line/60 hover:bg-surface2/50">
                <td className="py-3"><Link href={`/dashboard/customers/${c.id}`} className="font-semibold hover:text-accent">{c.name}</Link>
                  {c.emailVerified && <BadgeCheck className="ms-1.5 inline h-4 w-4 text-[var(--good)]" aria-label="Email verified" />}
                  <span className="block text-[13px] text-muted">{c.company ? `${c.company} · ` : ""}{c.email}</span></td>
                <td className="py-3 text-muted">{c.country || "—"}</td>
                <td className="tnum py-3 text-right">{c.invoiceCount}</td>
                <td className="tnum py-3 text-right font-medium">{formatMoney(c.lifetimeMinor, org?.currency ?? "PKR")}</td>
                <td className="tnum py-3 text-right text-muted">{formatMoney(c.outstandingMinor, org?.currency ?? "PKR")}</td>
              </tr>))}</tbody>
          </table></div>}
      </Card>
    </>
  );
}
