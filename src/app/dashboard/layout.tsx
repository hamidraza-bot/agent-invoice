import type { ReactNode } from "react";
import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { safe } from "@/lib/utils";
import { DashboardShell } from "@/components/shell";

export const dynamic = "force-dynamic";
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const org = safe(() => services.getOrganization(HUMAN_CTX.organizationId), null);
  const pending = safe(() => services.listApprovals(HUMAN_CTX, "pending").length, 0);
  const keys = safe(() => services.listApiKeys(HUMAN_CTX).filter((k) => !k.revokedAt).length, 0);
  const invoices = safe(() => services.listInvoices(HUMAN_CTX, { pageSize: 1 }).total, 0);
  const customers = safe(() => services.listCustomers(HUMAN_CTX).length, 0);
  const onboarding = [
    { label: "Add your first customer", done: customers > 0, href: "/dashboard/customers" },
    { label: "Create an invoice", done: invoices > 0, href: "/dashboard/invoices/new" },
    { label: "Connect Claude / ChatGPT", done: keys > 0, href: "/dashboard/connect" },
    { label: "Review an approval", done: pending === 0 && invoices > 0, href: "/dashboard/approvals" },
    { label: "Set a governance policy", done: safe(() => services.listPolicies(HUMAN_CTX).some((p) => p.enabled), false), href: "/dashboard/settings" },
  ];
  return (
    <DashboardShell orgName={org?.name ?? "Demo workspace"} suspended={org?.agentsSuspended ?? false} pendingApprovals={pending} onboarding={onboarding}>
      {children}
    </DashboardShell>
  );
}
