import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { safe } from "@/lib/utils";
import { PageHead } from "@/components/ui";
import { InvoiceForm } from "@/components/invoice-form";

export const metadata = { title: "New invoice" };
export default function NewInvoice() {
  const org = safe(() => services.getOrganization(HUMAN_CTX.organizationId), null);
  const customers = safe(() => services.listCustomers(HUMAN_CTX), []);
  const today = new Date();
  const due = new Date(today); due.setDate(due.getDate() + 14);
  return (
    <>
      <PageHead title="New invoice" sub="Draft first — sending always asks for your confirmation." />
      <InvoiceForm
        customers={customers.map((c) => ({ id: c.id, name: c.name, email: c.email }))}
        org={{ name: org?.name ?? "Your business", logoUrl: org?.logoUrl ?? null, accentColor: org?.accentColor ?? "#4f46e5", footerMessage: org?.footerMessage ?? "", template: org?.template ?? "minimal" }}
        initial={{
          customerId: customers[0]?.id ?? "", currency: org?.currency ?? "PKR",
          issueDate: today.toISOString(), dueDate: due.toISOString(),
          items: [{ description: "", quantity: 1, unitPriceMinor: 0 }],
          discountMinor: 0, taxRateBps: org?.taxRateBps ?? 0, notes: "", recurring: "none",
          number: org ? `${org.invoicePrefix}-${new Date().getFullYear()}-${String(org.nextInvoiceSeq).padStart(4, "0")}` : "INV-0001",
          status: "draft",
        }} />
    </>
  );
}
