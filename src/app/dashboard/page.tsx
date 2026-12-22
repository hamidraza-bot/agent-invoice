import Link from "next/link";
import { AlertTriangle, ArrowRight, Bot, CalendarClock, CircleDollarSign, HandCoins, Timer } from "lucide-react";
import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { formatMoney } from "@/lib/contracts";
import { safe, timeAgo } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHead } from "@/components/ui";
import { AnimatedCounter, ForecastChart, RevenueChart, StatusDonut } from "@/components/charts";

export const metadata = { title: "Overview" };
export default function Overview() {
  const s = safe(() => services.dashboardSummary(HUMAN_CTX), null);
  const audit = safe(() => services.listAudit(HUMAN_CTX, { actorType: "agent", pageSize: 8 }).entries, []);
  const forecast = safe(() => services.forecast(HUMAN_CTX), null);
  if (!s) return <EmptyState title="Dashboard data unavailable" body="The service layer could not be reached. Demo data may be resetting — refresh in a moment." />;
  const kpis = [
    { label: "Revenue this month", value: s.revenueThisMonthMinor, currency: s.currency, icon: CircleDollarSign },
    { label: "Outstanding", value: s.outstandingMinor, currency: s.currency, icon: HandCoins },
    { label: "Overdue", value: s.overdueMinor, currency: s.currency, icon: AlertTriangle, sub: `${s.overdueCount} invoice${s.overdueCount === 1 ? "" : "s"}` },
    { label: "Avg days to pay", value: s.avgDaysToPay ?? 0, icon: Timer, sub: s.avgDaysToPay == null ? "No paid invoices yet" : "from issue to paid" },
  ];
  return (
    <>
      <PageHead title="Overview" sub="What your agents drafted, what needs you, and what's coming in."
        action={<Link href="/dashboard/invoices/new" className="grad rounded-xl px-4 py-2 text-sm font-semibold text-white">New invoice</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="fade-up">
            <p className="flex items-center gap-2 text-[13px] font-medium text-muted"><k.icon className="h-4 w-4 text-accent" />{k.label}</p>
            <p className="mt-2 text-[26px] font-bold tracking-tight">
              {"currency" in k && k.currency ? <AnimatedCounter value={k.value} currency={k.currency} /> : <AnimatedCounter value={k.value} suffix={k.label.includes("days") && s.avgDaysToPay != null ? "d" : ""} />}
            </p>
            {k.sub && <p className="mt-1 text-[13px] text-muted">{k.sub}</p>}
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-3 font-semibold">Revenue · last 6 months</h2>
          <RevenueChart data={s.revenueByMonth} currency={s.currency} />
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Invoices by status</h2>
          <StatusDonut counts={s.statusCounts} />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4 text-[var(--warn)]" />Needs attention</h2>
          {s.needsAttention.length === 0
            ? <p className="py-6 text-center text-sm text-muted">All clear — nothing overdue or stuck. 🎉</p>
            : <ul className="divide-y divide-line">{s.needsAttention.slice(0, 6).map((n) => (
              <li key={n.invoiceId}><Link href={`/dashboard/invoices/${n.invoiceId}`} className="flex items-center gap-3 py-3 hover:text-accent">
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{n.number} · {n.customerName}</span>
                <span className="block truncate text-[13px] text-muted">{n.reason}</span></span>
                <span className="tnum text-sm font-semibold">{formatMoney(n.totalMinor, n.currency)}</span>
              </Link></li>))}</ul>}
          <Link href="/dashboard/collections" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">Open collections<ArrowRight className="h-4 w-4 flip-rtl" /></Link>
        </Card>

        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Bot className="h-4 w-4 text-accent" />AI activity
            <span className="pulse-dot ms-1 h-2 w-2 rounded-full bg-[var(--good)]" aria-label="live" /></h2>
          {audit.length === 0
            ? <p className="py-6 text-center text-sm text-muted">No agent actions yet. Connect Claude to see activity here.</p>
            : <ol className="space-y-3">{audit.map((a) => (
              <li key={a.id} className="flex gap-3 text-sm">
                <span className="grad mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"><Bot className="h-3.5 w-3.5" /></span>
                <span className="min-w-0"><span className="font-medium">{a.actorName}</span>{" "}
                  <span className="text-muted">{a.action.replaceAll("_", " ")} · {a.entity}</span>
                  <span className="block text-xs text-muted">{timeAgo(a.createdAt)}</span></span>
              </li>))}</ol>}
          <Link href="/dashboard/audit" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">Full audit log<ArrowRight className="h-4 w-4 flip-rtl" /></Link>
        </Card>

        <Card>
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><CalendarClock className="h-4 w-4 text-accent" />Cash-flow forecast</h2>
          {forecast ? <>
            <p className="text-[13px] text-muted">Next 60 days expected: <span className="tnum font-semibold text-ink">{formatMoney(forecast.next60TotalMinor, s.currency)}</span></p>
            <ForecastChart data={forecast.next30} currency={s.currency} />
            <p className="text-xs text-muted">{forecast.method}</p>
          </> : <p className="py-6 text-center text-sm text-muted">Forecast unavailable.</p>}
          {s.topCustomers.length > 0 && <>
            <h3 className="mb-2 mt-5 text-sm font-semibold">Top customers</h3>
            <ul className="space-y-1.5">{s.topCustomers.slice(0, 4).map((c) => (
              <li key={c.customerId} className="flex justify-between text-sm"><Link className="hover:text-accent" href={`/dashboard/customers/${c.customerId}`}>{c.name}</Link>
                <span className="tnum font-medium">{formatMoney(c.lifetimeMinor, s.currency)}</span></li>))}</ul>
          </>}
        </Card>
      </div>
      <p className="mt-5 text-center text-[13px] text-muted"><Badge tone="agent">Via Claude</Badge> badges mark agent-created records everywhere in the dashboard.</p>
    </>
  );
}
