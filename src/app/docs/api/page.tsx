import { services } from "@/lib/services";
import { safe } from "@/lib/utils";
import { MarketingPage } from "@/components/marketing";
import { ApiDocsClient } from "@/components/api-docs-client";

export const metadata = { title: "API docs" };
export default function ApiDocsPage() {
  const tools = safe(() => services.toolDefinitions(), []);
  return (
    <MarketingPage title="API & MCP docs" sub="REST for humans, MCP for agents. Money is always integer minor units (PKR 50,000 = 5000000). Writes accept idempotency_key and dry_run.">
      <ApiDocsClient tools={tools} />
    </MarketingPage>
  );
}
