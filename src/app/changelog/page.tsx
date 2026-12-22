import { MarketingPage } from "@/components/marketing";
import { Badge } from "@/components/ui";

export const metadata = { title: "Changelog" };
const ENTRIES = [
  { v: "v1.0.0", date: "22 Dec 2026", tag: "Launch", items: [
    "Headless invoicing over MCP: 13 typed tools for Claude, ChatGPT and any MCP client",
    "Approvals inbox with approve-with-edits, rejection reasons, expiry and keyboard shortcuts",
    "Governance: policies, per-agent budgets/scopes, pause + kill switch",
    "Hash-chained audit log with one-click integrity verification",
    "EN / اردو RTL interface, collections drafts in English, Urdu and Roman Urdu",
    "Playground, paste-anything intake with confidence scores, cash-flow forecast",
    "3 invoice templates, print/PDF route, public invoice links, PWA offline shell",
  ] },
];
export default function Changelog() {
  return (
    <MarketingPage title="Changelog" sub="What shipped, honestly dated. Simulated paths stay labelled simulated in the product.">
      <div className="space-y-8">
        {ENTRIES.map((e) => (
          <article key={e.v} className="card p-6">
            <p className="flex flex-wrap items-center gap-3">
              <span className="tnum text-lg font-bold">{e.v}</span><Badge tone="agent">{e.tag}</Badge>
              <span className="text-sm text-muted">{e.date}</span>
            </p>
            <ul className="mt-4 list-disc space-y-2 ps-5 text-sm leading-relaxed text-muted">
              {e.items.map((i) => <li key={i}>{i}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </MarketingPage>
  );
}
