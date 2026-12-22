"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight, Bot, Check, FileText, LayoutDashboard, PlugZap, Receipt,
  ScrollText, Search, Settings, ShieldCheck, Sparkles, Users,
} from "lucide-react";

export interface LandingHeroData {
  revenueThisMonthMinor: number;
  outstandingMinor: number;
  overdueMinor: number;
  overdueCount: number;
  avgDaysToPay: number | null;
  revenueByMonth: { month: string; revenueMinor: number }[];
  statusCounts: { draft: number; sent: number; paid: number; overdue: number; void: number };
  activity: { action: string; actorName: string; when: string }[];
}

const LIME = "#b8f135";
const money = (minor: number) =>
  "Rs " + Math.round(minor / 100).toLocaleString("en-PK");

function Counter({ value, format }: { value: number; format: (n: number) => string }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(reduced ? value : 0);
  const started = useRef(false);
  useEffect(() => {
    if (reduced || started.current) return;
    started.current = true;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400);
      setN(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value, reduced]);
  return <span className="tnum">{format(n)}</span>;
}

const glass =
  "rounded-2xl border border-white/10 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_40px_-18px_rgba(0,0,0,0.65)] backdrop-blur-md";

function Pill({ children, tone = "lime" }: { children: React.ReactNode; tone?: "lime" | "amber" | "white" }) {
  const cls =
    tone === "lime"
      ? "bg-[#b8f135]/15 text-[#d7ff7a] border-[#b8f135]/30"
      : tone === "amber"
        ? "bg-amber-400/15 text-amber-200 border-amber-300/30"
        : "bg-white/10 text-emerald-50 border-white/15";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cls}`}>
      {children}
    </span>
  );
}

function Sparkline({ points }: { points: number[] }) {
  const max = Math.max(...points, 1);
  const pts = points
    .map((p, i) => `${(i / Math.max(1, points.length - 1)) * 100},${30 - (p / max) * 26}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-full" aria-hidden preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={LIME} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Gauge({ value, max = 45 }: { value: number; max?: number }) {
  const reduced = useReducedMotion();
  const frac = Math.min(1, value / max);
  const r = 34;
  const arc = Math.PI * r;
  return (
    <svg viewBox="0 0 84 48" className="h-12 w-[84px]" role="img" aria-label={`Average days to pay gauge: ${value} days`}>
      <path d="M8 44 A34 34 0 0 1 76 44" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="8" strokeLinecap="round" />
      <motion.path
        d="M8 44 A34 34 0 0 1 76 44" fill="none" stroke={LIME} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={arc}
        initial={{ strokeDashoffset: reduced ? arc * (1 - frac) : arc }}
        animate={{ strokeDashoffset: arc * (1 - frac) }}
        transition={{ duration: reduced ? 0 : 1.4, ease: "easeOut", delay: 0.4 }}
      />
    </svg>
  );
}

function Donut({ counts }: { counts: LandingHeroData["statusCounts"] }) {
  const reduced = useReducedMotion();
  const segs = [
    { label: "Paid", value: counts.paid, color: LIME },
    { label: "Sent", value: counts.sent, color: "#34d399" },
    { label: "Overdue", value: counts.overdue, color: "#fbbf24" },
    { label: "Draft", value: counts.draft, color: "rgba(255,255,255,0.35)" },
  ];
  const total = Math.max(1, segs.reduce((s, x) => s + x.value, 0));
  const r = 40;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0 -rotate-90" role="img"
        aria-label={`Invoice status: ${segs.map((s) => `${s.label} ${s.value}`).join(", ")}`}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="13" />
        {segs.map((s) => {
          const len = (s.value / total) * c;
          const el = (
            <motion.circle key={s.label} cx="50" cy="50" r={r} fill="none" stroke={s.color} strokeWidth="13"
              strokeDasharray={`${Math.max(0, len - 2)} ${c - len + 2}`}
              initial={{ strokeDashoffset: reduced ? -offset : 0 }}
              animate={{ strokeDashoffset: -offset }}
              transition={{ duration: reduced ? 0 : 1.1, ease: "easeOut", delay: 0.3 }} />
          );
          offset += len;
          return el;
        })}
      </svg>
      <ul className="space-y-1.5 text-[13px]">
        {segs.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-emerald-50/85">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.label}
            <span className="tnum ms-auto ps-3 font-semibold text-white">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const NAV = [
  { icon: LayoutDashboard, label: "Overview", active: true },
  { icon: Receipt, label: "Invoices" },
  { icon: Users, label: "Customers" },
  { icon: ShieldCheck, label: "Approvals" },
  { icon: ScrollText, label: "Audit log" },
  { icon: PlugZap, label: "Connect AI" },
  { icon: Settings, label: "Settings" },
];

export function LandingHero({ data }: { data: LandingHeroData }) {
  const reduced = useReducedMotion();
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!sent) return;
    const id = setTimeout(() => setSent(false), 5000);
    return () => clearTimeout(id);
  }, [sent]);

  const months = data.revenueByMonth.slice(-6);
  const maxRev = Math.max(...months.map((m) => m.revenueMinor), 1);
  const highlight = months.reduce((bi, m, i) => (m.revenueMinor > months[bi].revenueMinor ? i : bi), 0);
  const monthLabel = (key: string) => {
    const d = new Date(`${key}-02T00:00:00`);
    return Number.isNaN(d.getTime()) ? key : d.toLocaleString("en", { month: "short" });
  };

  const kpis = [
    {
      label: "Revenue this month", pill: <Pill>Rising</Pill>,
      value: <Counter value={data.revenueThisMonthMinor} format={money} />,
      extra: <Sparkline points={months.map((m) => m.revenueMinor)} />,
    },
    {
      label: "Outstanding", pill: <Pill tone="white">Open</Pill>,
      value: <Counter value={data.outstandingMinor} format={money} />,
      extra: <p className="text-[12px] text-emerald-50/70">Sent + overdue, unpaid balance</p>,
    },
    {
      label: "Overdue", pill: <Pill tone="amber">{data.overdueCount} invoices</Pill>,
      value: <Counter value={data.overdueMinor} format={money} />,
      extra: <p className="text-[12px] text-emerald-50/70">Reminders draft in EN / اردو / Roman Urdu</p>,
    },
    {
      label: "Avg days to pay", pill: <Pill>Healthy</Pill>,
      value: (
        <Counter value={data.avgDaysToPay ?? 0}
          format={(n) => `${n.toFixed(1)}d`} />
      ),
      extra: <Gauge value={data.avgDaysToPay ?? 0} />,
    },
  ];

  const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: reduced ? 0 : 0.09, delayChildren: 0.15 } },
  };
  const rise = {
    hidden: { opacity: 0, y: reduced ? 0 : 18 },
    show: { opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.55, ease: "easeOut" as const } },
  };

  return (
    <section className="landing-hero relative overflow-hidden text-white" aria-label="AgentInvoice overview">
      {/* Immersive emerald texture: layered gradients + SVG noise, slow zoom */}
      <div aria-hidden className="landing-hero-bg absolute inset-0" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_0%,transparent_40%,rgba(2,20,13,0.55)_100%)]" />

      <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        {/* Editorial frame row */}
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-50/70">
          <span>AgentInvoice — headless invoicing</span>
          <span className="hidden sm:block">MCP · Approvals · Audit</span>
        </div>

        <div className="mt-10 grid items-end gap-8 lg:grid-cols-[1.25fr_1fr]">
          <motion.div initial="hidden" animate="show" variants={stagger}>
            <motion.p variants={rise} className="w-fit rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-[13px] font-medium text-emerald-50 backdrop-blur">
              <Sparkles className="me-1.5 inline h-3.5 w-3.5 text-[#b8f135]" />
              Invoicing your AI agent can run — safely
            </motion.p>
            <motion.h1 variants={rise} className="mt-5 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
              Ask Claude. <span className="text-[#b8f135]">Approve.</span>
              <br />Get paid.
            </motion.h1>
          </motion.div>
          <motion.div initial="hidden" animate="show" variants={stagger}>
            <motion.p variants={rise} className="text-[17px] leading-relaxed text-emerald-50/85">
              AgentInvoice is invoicing your AI agent runs over MCP — drafting, chasing and
              recording — while risky actions wait for your one-tap approval. English and اردو.
            </motion.p>
            <motion.div variants={rise} className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#b8f135] px-6 py-3.5 font-semibold text-[#0b2e1c] shadow-[0_16px_40px_-12px_rgba(184,241,53,0.55)] transition hover:bg-[#c9ff57]">
                Try the live demo — no login<ArrowRight className="h-4 w-4 flip-rtl" />
              </Link>
              <Link href="/dashboard/connect"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/[0.07] px-6 py-3.5 font-semibold text-white backdrop-blur transition hover:bg-white/[0.12]">
                <PlugZap className="h-4 w-4 text-[#b8f135]" />Connect your agent
              </Link>
            </motion.div>
            <motion.p variants={rise} className="mt-4 text-[13px] text-emerald-50/65">
              Demo mode is seeded sample data · Simulated paths are labelled · No card required
            </motion.p>
          </motion.div>
        </div>

        {/* Floating dashboard tablet */}
        <div className="relative mt-14">
          {/* Floating label chips over the scene */}
          <motion.span aria-hidden initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.9 }}
            className="absolute -top-5 left-6 z-20 hidden items-center gap-2 rounded-full border border-white/15 bg-[#0a3524]/85 px-3.5 py-1.5 text-[12px] font-medium shadow-lg backdrop-blur md:inline-flex">
            <span className="h-2 w-2 rounded-full bg-[#b8f135]" />INV-2026-0041 · Draft
          </motion.span>
          <motion.span aria-hidden initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 1.05 }}
            className="absolute -top-5 right-10 z-20 hidden items-center gap-2 rounded-full border border-white/15 bg-[#0a3524]/85 px-3.5 py-1.5 text-[12px] font-medium shadow-lg backdrop-blur md:inline-flex">
            <Bot className="h-3.5 w-3.5 text-[#b8f135]" />Via Claude · MCP
          </motion.span>
          <motion.span aria-hidden initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 1.2 }}
            className="absolute -left-3 bottom-24 z-20 hidden items-center gap-2 rounded-full border border-amber-300/30 bg-[#0a3524]/85 px-3.5 py-1.5 text-[12px] font-medium shadow-lg backdrop-blur lg:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />Approval requested
          </motion.span>

          <motion.div
            initial={{ opacity: 0, y: reduced ? 0 : 34, scale: reduced ? 1 : 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-[28px] border border-white/12 bg-gradient-to-br from-[#0d3d28]/95 via-[#082b1c]/95 to-[#051f14]/95 shadow-[0_60px_120px_-30px_rgba(0,0,0,0.75)] backdrop-blur-xl"
            aria-label="AgentInvoice dashboard preview with seeded demo data"
          >
            <div className="grid sm:grid-cols-[64px_1fr]">
              {/* Icon sidebar */}
              <nav aria-label="Dashboard preview" className="hidden flex-col items-center gap-1.5 border-e border-white/10 bg-black/20 py-5 sm:flex">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#b8f135] font-extrabold text-[#0b2e1c]" aria-hidden>A</span>
                {NAV.map((n) => (
                  <span key={n.label} title={n.label}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${n.active ? "bg-white/12 text-[#b8f135]" : "text-emerald-50/55"}`}>
                    <n.icon className="h-5 w-5" aria-hidden />
                    <span className="sr-only">{n.label}</span>
                  </span>
                ))}
                <span className="mt-auto flex items-center gap-1.5 text-[10px] font-medium text-emerald-50/60">
                  <span className="pulse-dot h-2 w-2 rounded-full bg-[#b8f135]" />Live
                </span>
              </nav>

              <div className="p-4 sm:p-6">
                {/* Top bar: search pill */}
                <div className="flex items-center gap-3">
                  <p className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.06] px-4 py-2.5 text-sm text-emerald-50/70">
                    <Search className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="truncate">Search invoices, customers, approvals…</span>
                    <kbd className="ms-auto hidden rounded-md border border-white/15 px-1.5 text-[11px] md:block">⌘K</kbd>
                  </p>
                  <Pill>Demo data</Pill>
                  <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#b8f135] text-sm font-bold text-[#0b2e1c] sm:flex" aria-hidden>H</span>
                </div>

                {/* KPI glass cards */}
                <motion.div initial="hidden" animate="show" variants={stagger}
                  className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {kpis.map((k) => (
                    <motion.article key={k.label} variants={rise} className={`${glass} p-4`}>
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-[12px] font-medium text-emerald-50/70">{k.label}</h2>
                        {k.pill}
                      </div>
                      <p className="mt-2 text-[26px] font-bold leading-none tracking-tight">{k.value}</p>
                      <div className="mt-3 flex min-h-8 items-end">{k.extra}</div>
                    </motion.article>
                  ))}
                </motion.div>

                {/* Charts + activity */}
                <motion.div initial="hidden" animate="show" variants={stagger}
                  className="mt-3 grid gap-3 lg:grid-cols-[1.35fr_1fr_1.1fr]">
                  <motion.article variants={rise} className={`${glass} p-4`}>
                    <div className="flex items-baseline justify-between">
                      <h2 className="text-sm font-semibold">Revenue · last 6 months</h2>
                      <span className="text-[11px] text-emerald-50/60">Demo</span>
                    </div>
                    <div className="mt-4 flex h-32 items-end gap-2.5" role="img"
                      aria-label={`Monthly revenue: ${months.map((m) => `${monthLabel(m.month)} ${money(m.revenueMinor)}`).join(", ")}`}>
                      {months.map((m, i) => (
                        <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                          <motion.div
                            initial={{ height: reduced ? `${Math.max(6, (m.revenueMinor / maxRev) * 100)}%` : "4%" }}
                            animate={{ height: `${Math.max(6, (m.revenueMinor / maxRev) * 100)}%` }}
                            transition={{ duration: reduced ? 0 : 0.9, delay: 0.35 + i * 0.08, ease: "easeOut" }}
                            className={`w-full rounded-t-lg ${i === highlight ? "bg-[#b8f135] shadow-[0_0_24px_rgba(184,241,53,0.45)]" : "bg-emerald-300/25"}`}
                          />
                          <span className={`text-[11px] ${i === highlight ? "font-semibold text-[#d7ff7a]" : "text-emerald-50/60"}`}>
                            {monthLabel(m.month)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.article>

                  <motion.article variants={rise} className={`${glass} p-4`}>
                    <h2 className="text-sm font-semibold">Invoice status</h2>
                    <div className="mt-3"><Donut counts={data.statusCounts} /></div>
                  </motion.article>

                  <motion.article variants={rise} className={`${glass} p-4`}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold">AI activity</h2>
                      <span className="flex items-center gap-1.5 text-[11px] text-emerald-50/65">
                        <span className="pulse-dot h-2 w-2 rounded-full bg-[#b8f135]" />Agent live
                      </span>
                    </div>
                    <ul className="mt-3 space-y-3">
                      {(data.activity.length ? data.activity : [
                        { action: "create_invoice", actorName: "Claude (demo)", when: "just now" },
                        { action: "request_send_invoice", actorName: "Claude (demo)", when: "2m ago" },
                        { action: "find_overdue_invoices", actorName: "Claude (demo)", when: "1h ago" },
                      ]).slice(0, 4).map((a, i) => (
                        <li key={`${a.action}-${i}`} className="flex items-start gap-2.5 text-[13px]">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10">
                            <Bot className="h-4 w-4 text-[#b8f135]" aria-hidden />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{a.action.replaceAll("_", " ")}</span>
                            <span className="block text-[12px] text-emerald-50/65">{a.actorName} · {a.when}</span>
                          </span>
                          <Pill tone="white">Via Claude</Pill>
                        </li>
                      ))}
                    </ul>
                  </motion.article>
                </motion.div>
              </div>
            </div>
          </motion.div>

          {/* Floating approval detail card */}
          <motion.div
            initial={{ opacity: 0, y: reduced ? 0 : 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.7, delay: reduced ? 0 : 1.15, ease: "easeOut" }}
            className="relative z-20 mx-auto mt-5 w-full max-w-sm rounded-3xl border border-white/15 bg-[#0a3524]/92 p-5 shadow-[0_40px_80px_-24px_rgba(0,0,0,0.8)] backdrop-blur-xl lg:absolute lg:-bottom-10 lg:right-8 lg:mt-0"
          >
            <div aria-live="polite">
              {!sent ? (
                <>
                  <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-amber-200">
                    <ShieldCheck className="h-4 w-4" />Approval requested
                  </p>
                  <p className="mt-2.5 font-semibold leading-snug">
                    Send INV-2026-0041 to Ayesha Khan
                  </p>
                  <p className="tnum mt-1 text-sm text-emerald-50/75">Rs 175,500 · due in 14 days · drafted Via Claude</p>
                  <div className="mt-4 flex gap-2.5">
                    <button type="button" onClick={() => setSent(true)}
                      className="flex-1 rounded-xl bg-[#b8f135] px-4 py-2.5 text-sm font-bold text-[#0b2e1c] transition hover:bg-[#c9ff57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8f135]">
                      Approve &amp; send
                    </button>
                    <Link href="/dashboard/approvals"
                      className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
                      Review
                    </Link>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[12px] text-emerald-50/60">
                    <FileText className="h-3.5 w-3.5" />Demo card — nothing is actually sent
                  </p>
                </>
              ) : (
                <motion.div initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }} animate={{ opacity: 1, scale: 1 }}>
                  <p className="flex items-center gap-2 font-semibold text-[#d7ff7a]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#b8f135] text-[#0b2e1c]">
                      <Check className="h-5 w-5" />
                    </span>
                    Sent · audit logged
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-emerald-50/80">
                    INV-2026-0041 is on its way to Ayesha Khan. Agent request + your approval
                    are both in the hash-chained audit log.
                  </p>
                  <button type="button" onClick={() => setSent(false)}
                    className="mt-4 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10">
                    Replay demo
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>

        <p className="mt-16 text-center text-[12px] font-medium uppercase tracking-[0.22em] text-emerald-50/55 lg:mt-24">
          Drafted by agents · Approved by humans · Audited always
        </p>
      </div>
    </section>
  );
}
