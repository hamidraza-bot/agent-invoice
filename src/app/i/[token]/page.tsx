import { notFound } from "next/navigation";
import { services } from "@/lib/services";
import { formatMoney } from "@/lib/contracts";
import { safe } from "@/lib/utils";
import { Badge } from "@/components/ui";
import { InvoicePreview } from "@/components/invoice-preview";
import { PublicPay } from "@/components/public-pay";
import { PrintButton } from "@/components/print-button";
import { Logo } from "@/components/shell";

export const metadata = { title: "Invoice", robots: { index: false } };
export default async function PublicInvoice({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = safe(() => services.getInvoiceByToken(token), null);
  if (!inv) notFound();
  const org = safe(() => services.getOrganization(inv.organizationId), null);
  const balance = Math.max(0, inv.totalMinor - inv.amountPaidMinor);
  const payable = balance > 0 && inv.status !== "void" && inv.status !== "paid";
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <span className="flex items-center gap-2"><Badge tone={inv.status}>{inv.status}</Badge><PrintButton /></span>
      </div>
      <InvoicePreview d={{
        orgName: org?.name ?? "Your supplier", logoUrl: org?.logoUrl, accent: org?.accentColor, footer: org?.footerMessage,
        template: org?.template ?? "minimal", number: inv.number, status: inv.status, currency: inv.currency,
        customerName: inv.customer?.name ?? "—", customerEmail: inv.customer?.email,
        issueDate: inv.issueDate, dueDate: inv.dueDate, notes: inv.notes, items: inv.items,
        discountMinor: inv.discountMinor,
        taxRateBps: inv.subtotalMinor - inv.discountMinor > 0 ? Math.round((inv.taxMinor / Math.max(1, inv.subtotalMinor - inv.discountMinor)) * 10000) : 0,
        amountPaidMinor: inv.amountPaidMinor,
      }} />
      <div className="no-print mt-6">
        {payable
          ? <PublicPay token={token} amountLabel={formatMoney(balance, inv.currency)} stripeConfigured={Boolean(process.env.STRIPE_SECRET_KEY)} />
          : <p className="text-center text-sm font-medium text-muted">
              {inv.status === "paid" ? "This invoice is paid in full. Thank you!" : inv.status === "void" ? "This invoice has been voided." : "No balance due."}
            </p>}
      </div>
      <p className="no-print mt-8 text-center text-[13px] text-muted">Sent with AgentInvoice — invoicing your AI agent can run, you approve.</p>
    </main>
  );
}
