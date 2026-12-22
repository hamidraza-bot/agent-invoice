import { MarketingPage } from "@/components/marketing";
import { StatusClient } from "@/components/status-client";
export const metadata = { title: "Status" };
export default function StatusPage() {
  return (
    <MarketingPage title="System status" sub="Live health, checked in your browser — not a static green badge.">
      <StatusClient />
    </MarketingPage>
  );
}
