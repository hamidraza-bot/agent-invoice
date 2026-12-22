import { MarketingPage } from "@/components/marketing";
export const metadata = { title: "Privacy" };
export default function Privacy() {
  return (
    <MarketingPage title="Privacy policy" sub="Plain language. Demo mode first, because that's what most visitors use.">
      <div className="prose-like space-y-6 text-[15px] leading-relaxed text-muted">
        <section><h2 className="mb-2 text-lg font-bold text-ink">Demo mode</h2>
          <p>The live demo uses seeded sample data in an ephemeral store. It resets periodically, is not linked to your identity, and nothing in demo mode sends real email or charges real money — simulated paths are labelled simulated.</p></section>
        <section><h2 className="mb-2 text-lg font-bold text-ink">What we store (production)</h2>
          <p>Your organization profile, customers, invoices, payments, approvals, policies and audit entries — the minimum needed to run invoicing. API keys are stored only as SHA-256 hashes; the raw key is shown once and never logged. Passwords and payment card details are never stored by us (auth via your identity provider, payments via Stripe where configured).</p></section>
        <section><h2 className="mb-2 text-lg font-bold text-ink">AI agents</h2>
          <p>Agents you connect act with the scopes you grant. Their actions are recorded in your audit log with the agent&rsquo;s name. We do not train models on your invoicing data. Text you paste into intake is processed to extract a draft for your review.</p></section>
        <section><h2 className="mb-2 text-lg font-bold text-ink">Your rights</h2>
          <p>Export everything (CSV/JSON) from Settings at any time. Delete your account and its data from the Settings danger zone. Revoke any agent key instantly, or suspend all agents with the kill switch.</p></section>
        <section><h2 className="mb-2 text-lg font-bold text-ink">Contact</h2>
          <p>Questions: open an issue on the project repository or contact the maintainer, Hamid Raza (FrontFlow Labs). This policy will be updated before any paid plan launches; material changes will be announced in the changelog.</p></section>
      </div>
    </MarketingPage>
  );
}
