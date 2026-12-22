"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Check, Clock, PencilLine, X } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Input, useToast } from "./ui";
import { act } from "./api";
import { cn, fmtDateTime } from "@/lib/utils";

export interface ApprovalRow {
  id: string; action: string; summary: string; status: string; requestedBy: string;
  expiresAt: string; createdAt: string; rejectionReason: string | null;
  payload: Record<string, unknown>;
}
function Countdown({ to }: { to: string }) {
  const [left, setLeft] = useState("");
  useEffect(() => {
    const tick = () => {
      const ms = new Date(to).getTime() - Date.now();
      if (ms <= 0) return setLeft("expired");
      const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
      setLeft(h > 0 ? `expires in ${h}h ${m}m` : `expires in ${m}m`);
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [to]);
  return <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--warn)]"><Clock className="h-3.5 w-3.5" />{left}</span>;
}
const ACTION_LABEL: Record<string, string> = {
  send_invoice: "Send invoice", void_invoice: "Void invoice",
  record_payment: "Record payment", send_reminder: "Send reminder",
};
export function ApprovalsClient({ pending, decided }: { pending: ApprovalRow[]; decided: ApprovalRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [focus, setFocus] = useState(0);
  const [busy, setBusy] = useState("");
  const [reason, setReason] = useState<Record<string, string>>({});
  const [editAmount, setEditAmount] = useState<Record<string, string>>({});
  const [editNote, setEditNote] = useState<Record<string, string>>({});
  const [showEdits, setShowEdits] = useState<Record<string, boolean>>({});

  async function decide(a: ApprovalRow, decision: "approved" | "rejected", withEdits = false) {
    setBusy(a.id);
    try {
      const edits: Record<string, unknown> = {};
      if (withEdits) {
        if (editAmount[a.id]) edits.amountMinor = Math.round(Number(editAmount[a.id]) * 100);
        if (editNote[a.id]) edits.note = editNote[a.id];
      }
      await act("decide_approval", { id: a.id, decision, reason: reason[a.id] || undefined, edits: Object.keys(edits).length ? edits : undefined });
      toast("success", decision === "approved" ? `Approved: ${a.summary}` : `Rejected — reason sent back to ${a.requestedBy}`);
      router.refresh();
    } catch (e) { toast("error", e instanceof Error ? e.message : "Could not decide approval"); }
    finally { setBusy(""); }
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      const cur = pending[focus];
      if (e.key === "j") setFocus((f) => Math.min(pending.length - 1, f + 1));
      else if (e.key === "k") setFocus((f) => Math.max(0, f - 1));
      else if (e.key === "a" && cur) decide(cur, "approved");
      else if (e.key === "r" && cur) decide(cur, "rejected");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, focus, reason]);

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-4 text-[13px] text-muted">Keyboard: <kbd className="rounded border border-line px-1.5">j</kbd>/<kbd className="rounded border border-line px-1.5">k</kbd> move · <kbd className="rounded border border-line px-1.5">a</kbd> approve · <kbd className="rounded border border-line px-1.5">r</kbd> reject</p>
        {pending.length === 0
          ? <Card><EmptyState icon={<Check className="h-6 w-6" />} title="Inbox zero 🎉" body="No agent requests waiting. When Claude wants to send, void or record a large payment, it will ask here first." /></Card>
          : <div className="space-y-4">{pending.map((a, i) => (
            <Card key={a.id} className={cn("fade-up", i === focus && "ring-2 ring-accent/50")}>
              <div className="flex flex-wrap items-start gap-3">
                <span className="grad flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"><Bot className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{ACTION_LABEL[a.action] ?? a.action.replaceAll("_", " ")}</p>
                  <p className="mt-0.5 text-sm text-muted">{a.summary}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                    <span>Requested by <span className="font-medium text-ink">{a.requestedBy}</span></span>
                    <span>{fmtDateTime(a.createdAt)}</span>
                    <Countdown to={a.expiresAt} />
                  </p>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[13px] font-medium text-accent">Exactly what will happen (payload)</summary>
                    <pre className="mt-2 overflow-x-auto rounded-xl bg-surface2 p-3 text-xs">{JSON.stringify(a.payload, null, 2)}</pre>
                  </details>
                  {showEdits[a.id] && (
                    <div className="mt-4 grid gap-3 rounded-2xl border border-line bg-surface2/50 p-4 sm:grid-cols-2">
                      <Field label="Edited amount (major units)"><Input type="number" min="0" step="any" value={editAmount[a.id] ?? ""} onChange={(e) => setEditAmount({ ...editAmount, [a.id]: e.target.value })} placeholder="Leave blank to keep" /></Field>
                      <Field label="Note for the record"><Input value={editNote[a.id] ?? ""} onChange={(e) => setEditNote({ ...editNote, [a.id]: e.target.value })} placeholder="e.g. discount approved by me" /></Field>
                    </div>
                  )}
                  <Field label="Rejection reason (sent back to the agent)">
                    <Input value={reason[a.id] ?? ""} onChange={(e) => setReason({ ...reason, [a.id]: e.target.value })} placeholder="Optional — helps the agent do better next time" className="mt-1" />
                  </Field>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <Button disabled={busy === a.id} onClick={() => decide(a, "approved")}><Check className="h-4 w-4" />Approve</Button>
                {showEdits[a.id]
                  ? <Button variant="secondary" disabled={busy === a.id} onClick={() => decide(a, "approved", true)}><PencilLine className="h-4 w-4" />Approve with edits</Button>
                  : <Button variant="secondary" onClick={() => setShowEdits({ ...showEdits, [a.id]: true })}><PencilLine className="h-4 w-4" />Approve with edits…</Button>}
                <Button variant="ghost" className="text-[var(--bad)]" disabled={busy === a.id} onClick={() => decide(a, "rejected")}><X className="h-4 w-4" />Reject</Button>
              </div>
            </Card>))}</div>}
      </div>
      {decided.length > 0 && (
        <section aria-label="Recently decided">
          <h2 className="mb-3 font-semibold">Recently decided</h2>
          <Card className="p-0"><ul className="divide-y divide-line">{decided.slice(0, 10).map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-sm">
              <Badge tone={a.status}>{a.status}</Badge>
              <span className="min-w-0 flex-1 truncate">{a.summary}</span>
              <span className="text-[13px] text-muted">{a.requestedBy} · {fmtDateTime(a.createdAt)}</span>
              {a.rejectionReason && <span className="w-full text-[13px] text-muted">Reason: {a.rejectionReason}</span>}
            </li>))}</ul></Card>
        </section>
      )}
    </div>
  );
}
