import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { safe } from "@/lib/utils";
import { PageHead } from "@/components/ui";
import { ConnectClient } from "@/components/connect-client";

export const metadata = { title: "Connect AI" };
export default function ConnectPage() {
  const org = safe(() => services.getOrganization(HUMAN_CTX.organizationId), null);
  const keys = safe(() => services.listApiKeys(HUMAN_CTX), []);
  const usage = safe(() => services.agentUsage(HUMAN_CTX), []);
  const tools = safe(() => services.toolDefinitions(), []);
  return (
    <>
      <PageHead title="Connect AI" sub="Give Claude, ChatGPT or any MCP client a scoped, budgeted identity — you stay in control." />
      <ConnectClient keys={keys} suspended={org?.agentsSuspended ?? false} usage={usage} tools={tools} />
    </>
  );
}
