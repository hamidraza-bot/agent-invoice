"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Bot, Check, FileText, Send, ShieldCheck, Sparkles } from "lucide-react";

const STEPS = [
  { icon: Bot, title: "You ask Claude", body: "“Invoice Acme PKR 85,000 for the landing page, due in 14 days.”" },
  { icon: FileText, title: "Invoice appears", body: "Claude calls create_invoice over MCP. A draft lands in your dashboard, tagged Via Claude." },
  { icon: ShieldCheck, title: "You approve", body: "Sending is risky, so it waits in Approvals. One tap — or edit the amount first." },
  { icon: Send, title: "Sent & tracked", body: "Customer gets a clean public link. Payment, reminders and audit trail follow automatically." },
];
export function LandingDemo() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(reduced ? 3 : 0);
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 2600);
    return () => clearInterval(id);
  }, [reduced]);
  return (
    <div className="card overflow-hidden p-0 shadow-[var(--shadow-lg)]" aria-label="Animated demo: ask Claude, invoice appears, you approve, it is sent">
      <div className="flex items-center gap-2 border-b border-line bg-surface2/60 px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-[#f04438]" /><span className="h-3 w-3 rounded-full bg-[#fdb022]" /><span className="h-3 w-3 rounded-full bg-[#12b76a]" />
        <span className="ms-2 text-[13px] font-medium text-muted">Claude → AgentInvoice (MCP)</span>
        <span className="ms-auto flex items-center gap-1.5 text-xs text-muted"><span className="pulse-dot h-2 w-2 rounded-full bg-[var(--good)]" />Agent activity live</span>
      </div>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="space-y-3 p-5" aria-live="polite">
          <motion.div key={`ask-${step}`} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ms-auto w-fit max-w-[92%] rounded-2xl rounded-br-md bg-surface2 px-4 py-3 text-sm">
            Invoice Acme PKR 85,000 for the landing page, due in 14 days.
          </motion.div>
          {step >= 1 && (
            <motion.div initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-fit max-w-[92%] rounded-2xl rounded-bl-md border border-line px-4 py-3 text-sm">
              <p className="flex items-center gap-1.5 font-medium"><Sparkles className="h-4 w-4 text-accent" />create_invoice</p>
              <p className="mt-1 text-muted">Draft <span className="tnum font-medium text-ink">INV-2026-0041</span> · Acme Studio · <span className="tnum font-medium text-ink">PKR 85,000</span></p>
            </motion.div>
          )}
          {step >= 2 && (
            <motion.div initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-fit max-w-[92%] rounded-2xl rounded-bl-md border border-[var(--warn)]/40 bg-[var(--warn-bg)] px-4 py-3 text-sm">
              <p className="font-medium text-[var(--warn)]">Approval requested: send INV-2026-0041?</p>
              <p className="mt-2 flex gap-2">
                <span className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-white ${step >= 3 ? "bg-[var(--good)]" : "grad"}`}><Check className="h-3.5 w-3.5" />{step >= 3 ? "Approved" : "Approve"}</span>
                <span className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-medium">Reject</span>
              </p>
            </motion.div>
          )}
          {step >= 3 && (
            <motion.p initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5 text-sm font-medium text-[var(--good)]">
              <Send className="h-4 w-4" />Sent. Public link + audit entry created.
            </motion.p>
          )}
        </div>
        <ol className="border-t border-line md:border-s md:border-t-0">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <button onClick={() => setStep(i)} aria-current={step === i ? "step" : undefined}
                className={`flex w-full items-start gap-3 px-5 py-4 text-left transition ${step === i ? "bg-surface2/70" : "opacity-60 hover:opacity-100"}`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${step >= i ? "grad text-white" : "bg-surface2 text-muted"}`}><s.icon className="h-[18px] w-[18px]" /></span>
                <span><span className="block text-sm font-semibold">{i + 1}. {s.title}</span><span className="mt-0.5 block text-[13px] text-muted">{s.body}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
