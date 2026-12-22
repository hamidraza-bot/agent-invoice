import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { safe } from "@/lib/utils";
import { PageHead } from "@/components/ui";
import { ApprovalsClient } from "@/components/approvals-client";

export const metadata = { title: "Approvals" };
export default function ApprovalsPage() {
  const pending = safe(() => services.listApprovals(HUMAN_CTX, "pending"), []);
  const all = safe(() => services.listApprovals(HUMAN_CTX, "all"), []);
  const decided = all.filter((a) => a.status !== "pending");
  const row = (a: (typeof all)[number]) => ({
    id: a.id, action: a.action, summary: a.summary, status: a.status, requestedBy: a.requestedBy,
    expiresAt: a.expiresAt, createdAt: a.createdAt, rejectionReason: a.rejectionReason, payload: a.payload,
  });
  return (
    <>
      <PageHead title="Approvals" sub={`${pending.length} waiting · risky agent actions stop here until you decide`} />
      <ApprovalsClient pending={pending.map(row)} decided={decided.map(row)} />
    </>
  );
}
