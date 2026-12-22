"use client";
import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { Badge, Button, Card } from "./ui";

export function StatusClient() {
  const [state, setState] = useState<{ loading: boolean; ok: boolean | null; detail: string; at: string }>(
    { loading: true, ok: null, detail: "Checking…", at: "" });
  async function check() {
    setState((s) => ({ ...s, loading: true }));
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      setState({
        loading: false, ok: res.ok,
        detail: typeof data.status === "string" ? data.status : res.ok ? "operational" : `HTTP ${res.status}`,
        at: new Date().toLocaleTimeString(),
      });
    } catch {
      setState({ loading: false, ok: false, detail: "unreachable", at: new Date().toLocaleTimeString() });
    }
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch live health on mount
  useEffect(() => { check(); }, []);
  const rows: [string, boolean | null][] = [
    ["Web app & dashboard", state.ok], ["MCP server (/api/mcp)", state.ok],
    ["REST API (/api/actions)", state.ok], ["Approvals & audit", state.ok],
  ];
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold"><Activity className="h-5 w-5 text-accent" />
          {state.loading ? "Checking systems…" : state.ok ? "All systems operational" : "Degraded — see below"}</p>
        <Button variant="secondary" size="sm" disabled={state.loading} onClick={check}><RefreshCw className="h-3.5 w-3.5" />Re-check</Button>
      </div>
      <ul className="mt-5 divide-y divide-line">
        {rows.map(([label, ok]) => (
          <li key={label} className="flex items-center justify-between py-3.5 text-sm">
            <span>{label}</span>
            {state.loading ? <Badge>checking</Badge> : <Badge tone={ok ? "approved" : "rejected"}>{ok ? "operational" : "issue"}</Badge>}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-muted" role="status">
        Live check against <code>/api/health</code>{state.at ? ` at ${state.at}` : ""} · status: {state.detail}.
        Demo data is ephemeral by design — a reset is not an outage.
      </p>
    </Card>
  );
}
