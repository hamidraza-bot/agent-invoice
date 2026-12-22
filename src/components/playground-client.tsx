"use client";
import { useRef, useState } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { Badge, Button, Card, useToast } from "./ui";
import { act } from "./api";

interface Turn { role: "user" | "tool"; text: string; tool?: string; args?: Record<string, unknown>; result?: unknown; ok?: boolean }
const PRESETS: { label: string; tool: string; args: Record<string, unknown> }[] = [
  { label: "Show dashboard summary", tool: "get_dashboard_summary", args: {} },
  { label: "List overdue invoices", tool: "find_overdue_invoices", args: {} },
  { label: "List customers", tool: "list_customers", args: {} },
  { label: "List recent invoices", tool: "list_invoices", args: { status: "all" } },
];
/** Very small intent mapper for free text → tool (server re-validates everything). */
function mapIntent(text: string): { tool: string; args: Record<string, unknown> } {
  const q = text.toLowerCase();
  if (q.includes("overdue")) return { tool: "find_overdue_invoices", args: {} };
  if (q.includes("customer")) return { tool: "list_customers", args: {} };
  if (q.includes("summary") || q.includes("revenue") || q.includes("dashboard")) return { tool: "get_dashboard_summary", args: {} };
  if (q.includes("paid")) return { tool: "list_invoices", args: { status: "paid" } };
  if (q.includes("draft")) return { tool: "list_invoices", args: { status: "draft" } };
  return { tool: "list_invoices", args: { status: "all", search: text } };
}
export function PlaygroundClient() {
  const toast = useToast();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  async function run(label: string, tool: string, args: Record<string, unknown>) {
    setTurns((t) => [...t, { role: "user", text: label }]);
    setBusy(true);
    try {
      const r = await act<{ ok?: boolean; message?: string; data?: unknown; result?: unknown; approvalId?: string }>("playground", { tool, args });
      setTurns((t) => [...t, {
        role: "tool", text: r.message ?? "Done", tool, args, ok: r.ok !== false,
        result: r.data ?? r.result ?? (r.approvalId ? { approvalId: r.approvalId } : undefined),
      }]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Tool call failed";
      setTurns((t) => [...t, { role: "tool", text: msg, tool, args, ok: false }]);
      toast("error", msg);
    } finally {
      setBusy(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
    }
  }
  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-4 rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn-bg)] px-4 py-2.5 text-center text-[13px] font-medium text-[var(--warn)]" role="note">
        Sandbox — tool calls run against the demo workspace. Risky actions still create approvals instead of executing.
      </p>
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Preset prompts">
        {PRESETS.map((p) => (
          <button key={p.label} disabled={busy} onClick={() => run(p.label, p.tool, p.args)}
            className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-muted transition hover:text-accent disabled:opacity-50">
            <Sparkles className="me-1 inline h-3.5 w-3.5 text-accent" />{p.label}</button>
        ))}
      </div>
      <Card className="min-h-80 p-5">
        {turns.length === 0
          ? <p className="py-16 text-center text-sm text-muted">Ask something like “which invoices are overdue?” — you&rsquo;ll see the exact MCP tool, arguments and result, live.</p>
          : <div className="space-y-4" aria-live="polite">{turns.map((t, i) => t.role === "user" ? (
            <div key={i} className="flex justify-end gap-2.5">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-surface2 px-4 py-2.5 text-sm">{t.text}</p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface2 text-muted"><User className="h-4 w-4" /></span>
            </div>
          ) : (
            <div key={i} className="flex gap-2.5">
              <span className="grad flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"><Bot className="h-4 w-4" /></span>
              <div className="min-w-0 max-w-[88%] rounded-2xl rounded-bl-md border border-line px-4 py-3 text-sm">
                <p className="flex flex-wrap items-center gap-2"><code className="font-semibold">{t.tool}</code>
                  <Badge tone={t.ok ? "approved" : "rejected"}>{t.ok ? "ok" : "error"}</Badge></p>
                <p className="mt-1 text-muted">{t.text}</p>
                <details className="mt-2">
                  <summary className="cursor-pointer text-[13px] font-medium text-accent">Arguments &amp; result</summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-surface2 p-3 text-xs">{JSON.stringify({ args: t.args, result: t.result }, null, 2)}</pre>
                </details>
              </div>
            </div>
          ))}</div>}
        {busy && <p className="mt-4 text-sm text-muted" role="status">Calling tool…</p>}
        <div ref={endRef} />
      </Card>
      <form className="mt-4 flex gap-2" onSubmit={(e) => {
        e.preventDefault();
        if (!input.trim() || busy) return;
        const { tool, args } = mapIntent(input.trim());
        run(input.trim(), tool, args);
        setInput("");
      }}>
        <label className="sr-only" htmlFor="pg-input">Ask the agent playground</label>
        <input id="pg-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask… e.g. “show overdue invoices”"
          className="flex-1 rounded-2xl border border-line bg-surface px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" />
        <Button type="submit" disabled={busy || !input.trim()} aria-label="Send"><Send className="h-4 w-4" />Run</Button>
      </form>
    </div>
  );
}
