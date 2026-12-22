import { notFound } from "next/navigation";
import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { safe } from "@/lib/utils";
import { InvoicePreview } from "@/components/invoice-preview";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Print invoice" };
export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = safe(() => services.getInvoice(HUMAN_CTX, id), null);
  if (!inv) notFound();
  const org = safe(() => services.getOrganization(HUMAN_CTX.organizationId), null);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-5 flex items-center justify-between">
        <h1 className="text-xl font-bold">Print / save as PDF — {inv.number}</h1>
        <PrintButton />
      </div>
      <InvoicePreview d={{
        orgName: org?.name ?? "Your business", logoUrl: org?.logoUrl, accent: org?.accentColor, footer: org?.footerMessage,
        template: org?.template ?? "minimal", number: inv.number, status: inv.status, currency: inv.currency,
        customerName: inv.customer?.name ?? "—", customerEmail: inv.customer?.email,
        issueDate: inv.issueDate, dueDate: inv.dueDate, notes: inv.notes, items: inv.items,
        discountMinor: inv.discountMinor,
        taxRateBps: inv.subtotalMinor - inv.discountMinor > 0 ? Math.round((inv.taxMinor / Math.max(1, inv.subtotalMinor - inv.discountMinor)) * 10000) : 0,
        amountPaidMinor: inv.amountPaidMinor,
      }} />
    </div>
  );
}
