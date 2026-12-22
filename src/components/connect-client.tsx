"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound, Pause, Play, Power, ShieldAlert, Trash2 } from "lucide-react";
import { SCOPES, type Scope } from "@/lib/contracts";
import { Badge, Button, Card, EmptyState, Field, Input, useToast } from "./ui";
import { act } from "./api";
import { UsageChart } from "./charts";
import { cn, fmtDate, timeAgo } from "@/lib/utils";

export interface KeyRow {
  id: string; name: string; prefix: string; scopes: Scope[]; lastUsedAt: string | null;
  revokedAt: string | null; paused: boolean; expiresAt: string | null;
  dailyActionBudget: number; actionsToday: number; createdAt: string;
}
function CopyBlock({ label, text }: { label: string; text: string }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium">{label}</p>
      <div className="flex items-start gap-2 rounded-2xl bg-[#12121f] p-3.5 text-[#e8e8f5]">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre-wrap break-all text-[13px] leading-relaxed">{text}</code>
        <button aria-label={`Copy ${label}`} className="shrink-0 rounded-lg p-1.5 hover:bg-white/10"
          onClick={async () => { await navigator.clipboard.writeText(text).catch(() => {}); setCopied(true); toast("success", "Copied"); setTimeout(() => setCopied(false), 1600); }}>
          {copied ? <Check className="h-4 w-4 text-[var(--good)]" /> : <Copy className="h-4 w-4" />}</button>
      </div>
    </div>
  );
}
export function ConnectClient({ keys, suspended, usage, tools }: {
  keys: KeyRow[]; suspended: boolean;
  usage: { agentName: string; actions: number; approvalsRequested: number; lastActive: string | null }[];
  tools: { name: string; title: string; description: string; readOnly: boolean; destructive: boolean }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [origin, setOrigin] = useState("https://agent-invoice.vercel.app");
  const [name, setName] = useState("Claude");
  const [scopes, setScopes] = useState<Scope[]>([...SCOPES]);
  const [budget, setBudget] = useState(100);
  const [expiry, setExpiry] = useState("");
  const [rawKey, setRawKey] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [testResult, setTestResult] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- origin is browser-only external state
  useEffect(() => setOrigin(window.location.origin), []);
  const shownKey = rawKey ?? "YOUR_API_KEY";
  const toggleScope = (s: Scope) => setScopes((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]));

  async function run(action: string, payload: Record<string, unknown>, ok: string) {
    setBusy(action);
    try { const r = await act<Record<string, unknown>>(action, payload); toast("success", ok); router.refresh(); return r; }
    catch (e) { toast("error", e instanceof Error ? e.message : "Action failed"); return null; }
    finally { setBusy(""); }
  }
  return (
    <div className="space-y-6">
      {/* Kill switch */}
      <Card className={cn(suspended && "border-[var(--bad)]/50 bg-[var(--bad-bg)]/40")}>
        <div className="flex flex-wrap items-center gap-4">
          <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl text-white", suspended ? "bg-[var(--bad)]" : "grad")}><Power className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Kill switch {suspended ? "— agents are SUSPENDED" : ""}</h2>
            <p className="text-sm text-muted">{suspended
              ? "All agent keys are blocked right now. Humans can still use the dashboard."
              : "One tap stops every agent instantly — keys, MCP tools, everything. Humans keep working."}</p>
          </div>
          <Button variant={suspended ? "primary" : "danger"} disabled={busy === "kill_switch"}
            onClick={() => { if (suspended || confirm("Suspend ALL agents immediately?")) run("kill_switch", { suspended: !suspended }, suspended ? "Agents re-enabled" : "All agents suspended"); }}>
            <ShieldAlert className="h-4 w-4" />{suspended ? "Re-enable agents" : "Suspend all agents"}</Button>
        </div>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {/* Create key */}
        <Card>
          <h2 className="flex items-center gap-2 font-semibold"><KeyRound className="h-4 w-4 text-accent" />Create an agent key</h2>
          <p className="mt-1 text-sm text-muted">Each agent gets its own identity, scopes and daily budget. The raw key is shown <strong>once</strong> and stored only as a SHA-256 hash.</p>
          <div className="mt-4 space-y-4">
            <Field label="Agent name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Claude, ChatGPT, n8n…" /></Field>
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium">Scopes</legend>
              <div className="grid grid-cols-2 gap-2">
                {SCOPES.map((s) => (
                  <label key={s} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-[13px] has-checked:border-accent has-checked:bg-surface2">
                    <input type="checkbox" checked={scopes.includes(s)} onChange={() => toggleScope(s)} />{s}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Daily action budget"><Input type="number" min="1" value={budget} onChange={(e) => setBudget(Number(e.target.value))} /></Field>
              <Field label="Expires (optional)"><Input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></Field>
            </div>
            <Button disabled={busy === "create_api_key" || !name.trim() || scopes.length === 0} onClick={async () => {
              const r = await run("create_api_key", { name, scopes, dailyActionBudget: budget, expiresAt: expiry ? new Date(expiry).toISOString() : null }, "API key created — copy it now, it won't be shown again");
              if (r && typeof r.rawKey === "string") setRawKey(r.rawKey);
            }}>Create key</Button>
            {rawKey && (
              <div className="rounded-2xl border border-[var(--warn)]/50 bg-[var(--warn-bg)] p-4" role="alert">
                <p className="mb-2 text-sm font-semibold text-[var(--warn)]">Copy this key now — shown once only.</p>
                <CopyBlock label="Your new API key" text={rawKey} />
              </div>
            )}
          </div>
        </Card>

        {/* Snippets */}
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Connect your agent</h2>
            <Button variant="secondary" size="sm" disabled={busy === "test_connection"} onClick={async () => {
              setBusy("test_connection");
              try {
                const r = await act<{ ok?: boolean; message?: string; tools?: number }>("test_connection");
                setTestResult(r.message ?? `Connection OK${r.tools ? ` · ${r.tools} tools available` : ""}`);
                toast("success", "MCP connection test passed");
              } catch (e) { setTestResult(e instanceof Error ? e.message : "Test failed"); toast("error", "Connection test failed"); }
              finally { setBusy(""); }
            }}>Test connection</Button>
          </div>
          {testResult && <p role="status" className="rounded-xl bg-surface2 px-3.5 py-2.5 text-sm">{testResult}</p>}
          <CopyBlock label="Claude Code (terminal)" text={`claude mcp add --transport http agent-invoice ${origin}/api/mcp --header "Authorization: Bearer ${shownKey}"`} />
          <div className="text-sm">
            <p className="mb-1.5 font-medium">Claude custom connector</p>
            <ol className="list-decimal space-y-1 ps-5 text-muted">
              <li>Claude → Settings → Connectors → <span className="text-ink">Add custom connector</span></li>
              <li>Name: <span className="text-ink">AgentInvoice</span> · URL: <code className="text-ink">{origin}/api/mcp</code></li>
              <li>Sign in when prompted (OAuth), review scopes on the consent screen, approve.</li>
            </ol>
          </div>
          <div className="text-sm">
            <p className="mb-1.5 font-medium">ChatGPT developer-mode connector</p>
            <ol className="list-decimal space-y-1 ps-5 text-muted">
              <li>ChatGPT → Settings → Connectors → Advanced → enable <span className="text-ink">Developer mode</span></li>
              <li>Create connector → MCP server URL: <code className="text-ink">{origin}/api/mcp</code></li>
              <li>Authenticate with OAuth or paste your API key as a Bearer token.</li>
            </ol>
          </div>
          <CopyBlock label="Generic MCP client (mcpServers JSON)" text={JSON.stringify({ mcpServers: { "agent-invoice": { type: "http", url: `${origin}/api/mcp`, headers: { Authorization: `Bearer ${shownKey}` } } } }, null, 2)} />
        </Card>
      </div>

      {/* Keys list */}
      <Card>
        <h2 className="mb-2 font-semibold">Agent keys</h2>
        {keys.length === 0
          ? <EmptyState icon={<KeyRound className="h-6 w-6" />} title="No agent keys yet" body="Create one above, then paste the Claude Code command — your agent can draft its first invoice in under a minute." />
          : <ul className="divide-y divide-line">{keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-3 py-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">{k.name}
                  {k.revokedAt ? <Badge tone="rejected">revoked</Badge> : k.paused ? <Badge tone="pending">paused</Badge> : <Badge tone="approved">active</Badge>}
                </p>
                <p className="tnum mt-0.5 text-[13px] text-muted">{k.prefix}… · {k.scopes.join(", ")}</p>
                <p className="text-[13px] text-muted">
                  {k.actionsToday}/{k.dailyActionBudget} actions today
                  {k.lastUsedAt ? ` · last used ${timeAgo(k.lastUsedAt)}` : " · never used"}
                  {k.expiresAt ? ` · expires ${fmtDate(k.expiresAt)}` : ""} · created {fmtDate(k.createdAt)}
                </p>
                <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-valuenow={k.actionsToday} aria-valuemax={k.dailyActionBudget} aria-label={`${k.name} daily budget used`}>
                  <div className="grad h-full" style={{ width: `${Math.min(100, (k.actionsToday / Math.max(1, k.dailyActionBudget)) * 100)}%` }} />
                </div>
              </div>
              {!k.revokedAt && (
                <span className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={busy === "pause_api_key"}
                    onClick={() => run("pause_api_key", { id: k.id, paused: !k.paused }, k.paused ? `${k.name} resumed` : `${k.name} paused`)}>
                    {k.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}{k.paused ? "Resume" : "Pause"}</Button>
                  <Button size="sm" variant="ghost" className="text-[var(--bad)]" disabled={busy === "revoke_api_key"}
                    onClick={() => { if (confirm(`Revoke ${k.name}'s key permanently?`)) run("revoke_api_key", { id: k.id }, `${k.name} key revoked`); }}>
                    <Trash2 className="h-3.5 w-3.5" />Revoke</Button>
                </span>
              )}
            </li>))}</ul>}
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Per-agent usage</h2>
          <UsageChart data={usage} />
          {usage.length > 0 && <ul className="mt-3 space-y-1 text-[13px] text-muted">
            {usage.map((u) => <li key={u.agentName}>{u.agentName}: {u.actions} actions · {u.approvalsRequested} approvals requested{u.lastActive ? ` · last active ${timeAgo(u.lastActive)}` : ""}</li>)}
          </ul>}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Live tool list <span className="text-muted">({tools.length} MCP tools)</span></h2>
          <ul className="max-h-96 space-y-2.5 overflow-y-auto pe-1">
            {tools.map((tool) => (
              <li key={tool.name} className="rounded-xl border border-line px-3.5 py-2.5">
                <p className="flex flex-wrap items-center gap-2 text-sm"><code className="font-semibold">{tool.name}</code>
                  {tool.readOnly && <Badge tone="sent">read-only</Badge>}
                  {tool.destructive && <Badge tone="overdue">destructive · approval</Badge>}
                </p>
                <p className="mt-0.5 text-[13px] text-muted">{tool.title} — {tool.description}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
