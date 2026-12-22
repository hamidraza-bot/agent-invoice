"use client";
import { useEffect, useRef, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney, type Currency } from "@/lib/contracts";

export function AnimatedCounter({ value, currency, suffix }: { value: number; currency?: Currency; suffix?: string }) {
  const [n, setN] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reduced-motion: jump straight to final value
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(value); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value]);
  return <span className="tnum">{currency ? formatMoney(n, currency) : n.toLocaleString()}{suffix}</span>;
}
const axis = { fontSize: 12, fill: "var(--muted)" };
const tip = { background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, color: "var(--ink)", fontSize: 13 };

export function RevenueChart({ data, currency }: { data: { month: string; revenueMinor: number }[]; currency: Currency }) {
  const rows = data.map((d) => ({ month: d.month, revenue: d.revenueMinor / 100 }));
  return (
    <div className="h-64" role="img" aria-label={`Revenue by month, latest ${data.length ? formatMoney(data[data.length - 1].revenueMinor, currency) : "no data"}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.45} /><stop offset="100%" stopColor="#4f46e5" stopOpacity={0.03} />
          </linearGradient></defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
          <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} />
          <YAxis tick={axis} axisLine={false} tickLine={false} width={64} tickFormatter={(v: number) => Intl.NumberFormat("en", { notation: "compact" }).format(v)} />
          <Tooltip contentStyle={tip} formatter={(v) => [formatMoney(Math.round(Number(v) * 100), currency), "Revenue"]} />
          <Area type="monotone" dataKey="revenue" stroke="#7c3aed" strokeWidth={2.5} fill="url(#rev)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
const STATUS_COLORS: Record<string, string> = { draft: "#a3a3bc", sent: "#2e90fa", paid: "#12b76a", overdue: "#f04438", void: "#d0d5dd" };
export function StatusDonut({ counts }: { counts: Record<string, number> }) {
  const rows = Object.entries(counts).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  if (!rows.length) return <p className="py-10 text-center text-sm text-muted">No invoices yet.</p>;
  return (
    <div>
      <div className="h-52" role="img" aria-label={rows.map((r) => `${r.name}: ${r.value}`).join(", ")}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3} strokeWidth={0}>
              {rows.map((r) => <Cell key={r.name} fill={STATUS_COLORS[r.name] ?? "#7c3aed"} />)}
            </Pie>
            <Tooltip contentStyle={tip} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] capitalize text-muted">
        {rows.map((r) => <li key={r.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[r.name] }} />{r.name} · {r.value}</li>)}
      </ul>
    </div>
  );
}
export function ForecastChart({ data, currency }: { data: { label: string; expectedMinor: number }[]; currency: Currency }) {
  const rows = data.map((d) => ({ label: d.label, expected: d.expectedMinor / 100 }));
  return (
    <div className="h-40" role="img" aria-label="Expected cash inflow forecast">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
          <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} interval="preserveStartEnd" />
          <YAxis tick={axis} axisLine={false} tickLine={false} width={56} tickFormatter={(v: number) => Intl.NumberFormat("en", { notation: "compact" }).format(v)} />
          <Tooltip contentStyle={tip} formatter={(v) => [formatMoney(Math.round(Number(v) * 100), currency), "Expected"]} />
          <Line type="monotone" dataKey="expected" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
export function UsageChart({ data }: { data: { agentName: string; actions: number; approvalsRequested: number }[] }) {
  if (!data.length) return <p className="py-8 text-center text-sm text-muted">No agent activity yet. Connect an agent to see usage here.</p>;
  return (
    <div className="h-56" role="img" aria-label={data.map((d) => `${d.agentName}: ${d.actions} actions`).join(", ")}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
          <XAxis dataKey="agentName" tick={axis} axisLine={false} tickLine={false} />
          <YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tip} />
          <Bar dataKey="actions" name="Actions" fill="#7c3aed" radius={[6, 6, 0, 0]} />
          <Bar dataKey="approvalsRequested" name="Approvals requested" fill="#c026d3" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
