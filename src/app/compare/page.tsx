import { Check, Minus } from "lucide-react";
import { MarketingPage } from "@/components/marketing";

export const metadata = { title: "Compare" };
const ROWS: [string, boolean, boolean, boolean][] = [
  ["AI agent drafts invoices over MCP", true, false, false],
  ["Human approval before send / void", true, false, false],
  ["Per-agent identity, scopes & budgets", true, false, false],
  ["Kill switch for all agents", true, false, false],
  ["Hash-chained audit log", true, false, true],
  ["Urdu + Roman Urdu collections", true, false, false],
  ["EN / اردو RTL interface", true, false, false],
  ["Public invoice links + partial payments", true, true, true],
  ["Recurring invoices & credit notes", true, true, true],
  ["Full accounting / payroll / inventory", false, true, true],
];
export default function Compare() {
  const cell = (v: boolean) => v
    ? <Check className="mx-auto h-5 w-5 text-[var(--good)]" aria-label="Yes" />
    : <Minus className="mx-auto h-5 w-5 text-muted" aria-label="No" />;
  return (
    <MarketingPage title="Why headless?" sub="Traditional invoicing tools were built for humans clicking forms. AgentInvoice is built for agents acting — with humans approving. Honest comparison: if you need payroll or inventory, use an accounting suite (and let your agent invoice here).">
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="border-b border-line text-left">
            <th className="px-5 py-4 font-semibold">Capability</th>
            <th className="px-4 py-4 text-center font-semibold text-accent">AgentInvoice</th>
            <th className="px-4 py-4 text-center font-semibold text-muted">Classic invoicing app</th>
            <th className="px-4 py-4 text-center font-semibold text-muted">Accounting suite</th>
          </tr></thead>
          <tbody>{ROWS.map(([label, a, b, c]) => (
            <tr key={label} className="border-b border-line/60 last:border-0">
              <td className="px-5 py-3.5">{label}</td><td className="px-4 py-3.5">{cell(a)}</td><td className="px-4 py-3.5">{cell(b)}</td><td className="px-4 py-3.5">{cell(c)}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <p className="mt-4 text-[13px] text-muted">Comparison is capability-based and generic (no competitor named) — verify against your current tool before switching.</p>
    </MarketingPage>
  );
}
