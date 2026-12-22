import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { safe } from "@/lib/utils";
import { PageHead } from "@/components/ui";
import { CollectionsClient } from "@/components/collections-client";
export const metadata = { title: "Collections" };
export default function CollectionsPage() {
  const rows = safe(() => services.collections(HUMAN_CTX), []);
  // eslint-disable-next-line react-hooks/purity -- server component: request-time overdue calc
  const now = Date.now();
  return (<>
    <PageHead title="Collections" sub={`${rows.length} overdue · drafts in English, اردو and Roman Urdu — sending always goes through approval`} />
    <CollectionsClient rows={rows.map(({ invoice, tone, drafts }) => ({
      invoiceId: invoice.id, number: invoice.number, customerName: invoice.customer?.name ?? "—",
      currency: invoice.currency, totalMinor: invoice.totalMinor, amountPaidMinor: invoice.amountPaidMinor,
      dueDate: invoice.dueDate, daysOverdue: Math.max(0, Math.floor((now - new Date(invoice.dueDate).getTime()) / 86400000)), tone, drafts,
    }))} />
  </>);
}
