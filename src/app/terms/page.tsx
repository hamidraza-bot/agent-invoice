import { MarketingPage } from "@/components/marketing";
export const metadata = { title: "Terms" };
export default function Terms() {
  return (
    <MarketingPage title="Terms of service" sub="Short and readable. Using AgentInvoice means you agree to these.">
      <div className="space-y-6 text-[15px] leading-relaxed text-muted">
        <section><h2 className="mb-2 text-lg font-bold text-ink">The service</h2>
          <p>AgentInvoice provides invoicing tools for humans and AI agents you authorize. You are responsible for the accuracy of invoices you send, your tax obligations, and the agents and API keys you create. Approvals exist so risky actions get your explicit decision — approving an action makes it yours.</p></section>
        <section><h2 className="mb-2 text-lg font-bold text-ink">Demo mode</h2>
          <p>Demo data is sample data, resets periodically, and carries no warranty or persistence promise. Simulated email/payment paths do not deliver email or move money.</p></section>
        <section><h2 className="mb-2 text-lg font-bold text-ink">Acceptable use</h2>
          <p>No spam invoicing, fraud, impersonation, or using agents to evade approval/policy controls. We may suspend keys or accounts that abuse the service or other people.</p></section>
        <section><h2 className="mb-2 text-lg font-bold text-ink">Liability</h2>
          <p>The service is provided “as is” during launch. To the extent permitted by law, liability is limited to fees paid in the prior 12 months. Keep your own exports — export is one click in Settings.</p></section>
        <section><h2 className="mb-2 text-lg font-bold text-ink">Changes</h2>
          <p>Pricing shown is placeholder launch pricing until a paid plan opens. Material term changes will be announced in the changelog before they apply.</p></section>
      </div>
    </MarketingPage>
  );
}
