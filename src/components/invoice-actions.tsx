"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Send, BadgeCheck, Ban, Copy, Link2, Printer, FileMinus2, HandCoins } from "lucide-react";
import { Button, Confetti, Field, Input, Modal, useToast } from "./ui";
import { act } from "./api";

export function InvoiceActions({ id, status, publicToken, balanceMinor }: { id: string; status: string; publicToken: string; balanceMinor: number }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [amount, setAmount] = useState(balanceMinor / 100);
  const [method, setMethod] = useState("Bank transfer");
  const [confetti, setConfetti] = useState(false);
  async function run(action: string, payload: Record<string, unknown> = {}, ok = "Done", go?: string) {
    setBusy(action);
    try {
      const r = await act<{ invoice?: { id: string }; id?: string; delivery?: string }>(action, { id, ...payload });
      toast("success", r.delivery === "simulated" ? `${ok} (simulated delivery — no email provider configured)` : ok);
      if (action === "mark_paid") { setConfetti(true); setTimeout(() => setConfetti(false), 2200); }
      if (go) router.push(go);
      else if ((r.invoice?.id ?? r.id) && (action === "duplicate_invoice" || action === "credit_note")) router.push(`/dashboard/invoices/${r.invoice?.id ?? r.id}`);
      router.refresh();
    } catch (e) { toast("error", e instanceof Error ? e.message : "Action failed"); }
    finally { setBusy(""); }
  }
  const publicUrl = typeof window !== "undefined" ? `${window.location.origin}/i/${publicToken}` : `/i/${publicToken}`;
  return (
    <div className="no-print flex flex-wrap gap-2">
      <Confetti show={confetti} />
      {status !== "paid" && status !== "void" && <Button onClick={() => run("send_invoice", {}, "Invoice sent")} disabled={!!busy}><Send className="h-4 w-4" />{status === "draft" ? "Send invoice" : "Resend"}</Button>}
      {status !== "paid" && status !== "void" && <Button variant="secondary" onClick={() => run("mark_paid", {}, "Marked paid — nice work 🎉")} disabled={!!busy}><BadgeCheck className="h-4 w-4" />Mark paid</Button>}
      {status !== "paid" && status !== "void" && <Button variant="secondary" onClick={() => setPayOpen(true)}><HandCoins className="h-4 w-4" />Record payment</Button>}
      <Button variant="secondary" onClick={() => run("duplicate_invoice", {}, "Duplicated as draft")} disabled={!!busy}><Copy className="h-4 w-4" />Duplicate</Button>
      <Button variant="secondary" onClick={() => run("credit_note", {}, "Credit note created")} disabled={!!busy}><FileMinus2 className="h-4 w-4" />Credit note</Button>
      <Button variant="secondary" onClick={async () => { await navigator.clipboard.writeText(publicUrl).catch(() => {}); toast("success", "Public link copied"); }}><Link2 className="h-4 w-4" />Copy public link</Button>
      <Link href={`/dashboard/invoices/${id}/print`} className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium hover:opacity-90"><Printer className="h-4 w-4" />Print / PDF</Link>
      {status !== "void" && status !== "paid" && <Button variant="ghost" className="text-[var(--bad)]" disabled={!!busy}
        onClick={() => { if (confirm("Void this invoice? This cannot be undone.")) run("void_invoice", {}, "Invoice voided"); }}><Ban className="h-4 w-4" />Void</Button>}
      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record payment">
        <div className="space-y-4">
          <Field label="Amount" hint={`Balance due: ${(balanceMinor / 100).toLocaleString()}`}>
            <Input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
          <Field label="Method"><Input value={method} onChange={(e) => setMethod(e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button disabled={busy === "record_payment"} onClick={async () => {
              await run("record_payment", { amountMinor: Math.round(amount * 100), method }, "Payment recorded");
              setPayOpen(false);
              if (Math.round(amount * 100) >= balanceMinor) { setConfetti(true); setTimeout(() => setConfetti(false), 2200); }
            }}>Record payment</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
