"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes } from "react";
import { CheckCircle2, X, XCircle, Info, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Toast system ---------- */
type Toast = { id: number; kind: "success" | "error" | "info"; text: string };
const ToastCtx = createContext<(kind: Toast["kind"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-4), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="no-print fixed bottom-20 right-4 z-[90] flex w-[min(92vw,360px)] flex-col gap-2 md:bottom-6">
        {toasts.map((t) => (
          <div key={t.id} role="status" className="glass fade-up flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm shadow-[var(--shadow-lg)]">
            {t.kind === "success" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--good)]" /> : t.kind === "error" ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bad)]" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--info)]" />}
            <span className="flex-1">{t.text}</span>
            <button aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}><X className="h-4 w-4 text-muted" /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Primitives ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" | "lg" };
export function Button({ variant = "primary", size = "md", className, ...p }: BtnProps) {
  return <button {...p} className={cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition hover:opacity-90 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50",
    size === "sm" && "px-3 py-1.5 text-[13px]", size === "md" && "px-4 py-2 text-sm", size === "lg" && "px-6 py-3 text-[15px]",
    variant === "primary" && "grad text-white shadow-[var(--shadow)]",
    variant === "secondary" && "border border-line bg-surface text-ink",
    variant === "ghost" && "text-muted hover:bg-surface2 hover:text-ink",
    variant === "danger" && "bg-[var(--bad)] text-white",
    className)} />;
}
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("card p-5", className)}>{children}</section>;
}
const badgeTones: Record<string, string> = {
  draft: "bg-surface2 text-muted", sent: "bg-[var(--info-bg)] text-[var(--info)]",
  paid: "bg-[var(--good-bg)] text-[var(--good)]", overdue: "bg-[var(--bad-bg)] text-[var(--bad)]",
  void: "bg-surface2 text-muted line-through", pending: "bg-[var(--warn-bg)] text-[var(--warn)]",
  approved: "bg-[var(--good-bg)] text-[var(--good)]", rejected: "bg-[var(--bad-bg)] text-[var(--bad)]",
  expired: "bg-surface2 text-muted", agent: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  human: "bg-surface2 text-muted", default: "bg-surface2 text-muted",
};
export function Badge({ tone = "default", children, className }: { tone?: string; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", badgeTones[tone] ?? badgeTones.default, className)}>{children}</span>;
}
export function ViaAgent({ name }: { name?: string }) {
  return <Badge tone="agent"><Sparkles className="h-3 w-3" aria-hidden />Via {name?.replace(/\s*\(demo\)/i, "") || "Claude"}</Badge>;
}
export const inputCls = "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";
export function Input(p: InputHTMLAttributes<HTMLInputElement>) { return <input {...p} className={cn(inputCls, p.className)} />; }
export function Select(p: SelectHTMLAttributes<HTMLSelectElement>) { return <select {...p} className={cn(inputCls, p.className)} />; }
export function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs text-[var(--bad)]">{error}</span>}
    </label>
  );
}
export function Skeleton({ className }: { className?: string }) { return <div aria-hidden className={cn("skeleton h-5 w-full", className)} />; }
export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      {icon && <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface2 text-muted">{icon}</div>}
      <p className="font-semibold">{title}</p>
      {body && <p className="max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLElement>("button,input,select,textarea")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-3 sm:items-center" onClick={onClose}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="card fade-up max-h-[92dvh] w-full max-w-lg overflow-y-auto p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-surface2"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
      {action}
    </div>
  );
}
/** Lightweight CSS confetti — used only when an invoice is paid. */
export function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  const colors = ["#4f46e5", "#7c3aed", "#c026d3", "#32d583", "#fdb022"];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[95] h-56 overflow-hidden">
      {Array.from({ length: 60 }).map((_, i) => (
        <span key={i} className="confetti-piece" style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i % 12) * 60}ms` }} />
      ))}
    </div>
  );
}
