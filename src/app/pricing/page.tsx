import Link from "next/link";
import { Check } from "lucide-react";
import { MarketingPage } from "@/components/marketing";

export const metadata = { title: "Pricing" };
const PLANS = [
  { name: "Free", price: "$0", per: "forever", cta: "Start in demo", features: ["1 agent key", "Unlimited draft invoices", "Approvals inbox", "EN / اردو interface", "Public invoice links", "Audit log"] },
  { name: "Pro", price: "$9", per: "/month", cta: "Start in demo", featured: true, features: ["5 agent keys + budgets", "Governance policies + kill switch", "Collections (EN/Urdu/Roman Urdu)", "Recurring invoices + credit notes", "Cash-flow forecast", "Webhooks + export"] },
  { name: "Team", price: "$24", per: "/month", cta: "Start in demo", features: ["Unlimited agents + seats", "Roles (owner/admin/member)", "OAuth connector sign-in", "Priority support", "Custom templates + branding", "Everything in Pro"] },
];
export default function Pricing() {
  return (
    <MarketingPage title="Pricing" sub="Placeholder launch pricing — the live demo is free, no card, seeded sample data. Final pricing will be confirmed before any paid plan opens.">
      <div className="grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => (
          <article key={p.name} className={`card p-6 ${p.featured ? "ring-2 ring-accent shadow-[var(--shadow-lg)]" : ""}`}>
            {p.featured && <p className="grad mb-3 w-fit rounded-full px-3 py-1 text-xs font-bold text-white">Most popular</p>}
            <h2 className="text-lg font-bold">{p.name}</h2>
            <p className="mt-2"><span className="tnum text-4xl font-extrabold">{p.price}</span><span className="text-muted"> {p.per}</span></p>
            <ul className="mt-5 space-y-2.5 text-sm text-muted">
              {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--good)]" />{f}</li>)}
            </ul>
            <Link href="/dashboard" className={`mt-6 block rounded-2xl px-5 py-3 text-center font-semibold ${p.featured ? "grad text-white" : "border border-line"}`}>{p.cta}</Link>
          </article>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-muted">Students &amp; early freelancers in Pakistan: talk to us — we would rather you invoice than churn. No pay-to-apply, ever.</p>
    </MarketingPage>
  );
}
