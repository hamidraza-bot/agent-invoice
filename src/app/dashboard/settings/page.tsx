import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { safe } from "@/lib/utils";
import { EmptyState, PageHead } from "@/components/ui";
import { SettingsClient } from "@/components/settings-client";

export const metadata = { title: "Settings" };
export default function SettingsPage() {
  const org = safe(() => services.getOrganization(HUMAN_CTX.organizationId), null);
  const policies = safe(() => services.listPolicies(HUMAN_CTX), []);
  const deliveries = safe(() => services.webhookDeliveries(HUMAN_CTX), []);
  return (
    <>
      <PageHead title="Settings" sub="Organization, branding, governance policies, webhooks and your data." />
      {org ? <SettingsClient org={org} policies={policies} deliveries={deliveries} />
        : <EmptyState title="Settings unavailable" body="The service layer could not be reached — refresh in a moment." />}
    </>
  );
}
