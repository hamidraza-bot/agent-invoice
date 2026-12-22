"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LayoutDashboard, FileText, Users, CheckSquare, ScrollText, PlugZap, FlaskConical, Inbox, HandCoins, Settings, Search, Moon, Sun, Plus, Bot, ShieldAlert, X, Check, ChevronRight, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import { t, type Lang } from "@/lib/i18n";
import { act } from "./api";
import { useToast } from "./ui";

const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });
export const useLang = () => useContext(LangCtx);

export function ThemeLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const th = localStorage.getItem("ai-theme");
    if (th === "dark" || (!th && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.dataset.theme = "dark";
    const l = localStorage.getItem("ai-lang") as Lang | null;
    if (l === "ur") applyLang("ur");
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  function applyLang(l: Lang) {
    setLangState(l);
    document.documentElement.lang = l === "ur" ? "ur" : "en";
    document.documentElement.dir = l === "ur" ? "rtl" : "ltr";
    document.body.classList.toggle("urdu", l === "ur");
    localStorage.setItem("ai-lang", l);
  }
  return <LangCtx.Provider value={{ lang, setLang: applyLang }}>{children}</LangCtx.Provider>;
}
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read theme applied pre-hydration
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);
  return (
    <button aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} className="rounded-xl p-2 text-muted hover:bg-surface2 hover:text-ink"
      onClick={() => { const n = !dark; setDark(n); document.documentElement.dataset.theme = n ? "dark" : "light"; localStorage.setItem("ai-theme", n ? "dark" : "light"); }}>
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
export function LangToggle() {
  const { lang, setLang } = useLang();
  return <button aria-label="Switch language / زبان بدلیں" onClick={() => setLang(lang === "en" ? "ur" : "en")}
    className="rounded-xl px-2.5 py-2 text-sm font-medium text-muted hover:bg-surface2 hover:text-ink">{t(lang, "language")}</button>;
}
export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="AgentInvoice home">
      <span className="grad flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-[var(--shadow)]"><Receipt className="h-5 w-5" /></span>
      {!compact && <span className="text-[17px] font-bold tracking-tight">Agent<span className="grad-text">Invoice</span></span>}
    </Link>
  );
}

const NAV = [
  { href: "/dashboard", key: "overview", icon: LayoutDashboard },
  { href: "/dashboard/invoices", key: "invoices", icon: FileText },
  { href: "/dashboard/customers", key: "customers", icon: Users },
  { href: "/dashboard/approvals", key: "approvals", icon: CheckSquare },
  { href: "/dashboard/collections", key: "collections", icon: HandCoins },
  { href: "/dashboard/connect", key: "connect", icon: PlugZap },
  { href: "/dashboard/playground", key: "playground", icon: FlaskConical },
  { href: "/dashboard/intake", key: "intake", icon: Inbox },
  { href: "/dashboard/audit", key: "audit", icon: ScrollText },
  { href: "/dashboard/settings", key: "settings", icon: Settings },
] as const;

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [nl, setNl] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reset palette query on open
  useEffect(() => { if (open) setQ(""); }, [open]);
  const items = useMemo(() => [
    ...NAV.map((n) => ({ label: t("en", n.key), href: n.href, hint: "Go to" })),
    { label: "New invoice", href: "/dashboard/invoices/new", hint: "Create" },
    { label: "New customer", href: "/dashboard/customers?new=1", hint: "Create" },
    { label: "Review approvals", href: "/dashboard/approvals", hint: "Action" },
    { label: "Connect Claude / ChatGPT", href: "/dashboard/connect", hint: "Action" },
    { label: "Pricing", href: "/pricing", hint: "Go to" },
  ].filter((i) => i.label.toLowerCase().includes(q.toLowerCase())), [q]);
  if (!open) return null;
  async function nlSearch() {
    try {
      const r = await act<{ explanation?: string; results?: unknown[] }>("nl_search", { query: q });
      setNl(`${r.explanation ?? "Matched invoices"} — ${r.results?.length ?? 0} result(s). Opening invoices…`);
      setTimeout(() => { onClose(); router.push(`/dashboard/invoices?search=${encodeURIComponent(q)}`); }, 900);
    } catch (e) { toast("error", e instanceof Error ? e.message : "Search failed"); }
  }
  return (
    <div className="fixed inset-0 z-[85] bg-black/50 p-4 pt-[12dvh]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" onClick={(e) => e.stopPropagation()} className="card fade-up mx-auto w-full max-w-xl overflow-hidden p-0">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="h-5 w-5 text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jump to… or ask: “overdue invoices over PKR 50,000”"
            aria-label="Command palette search" className="w-full bg-transparent py-3.5 text-[15px] outline-none placeholder:text-muted/70"
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); if (e.key === "Enter" && items[0]) { onClose(); router.push(items[0].href); } }} />
          <kbd className="rounded-md border border-line px-1.5 text-xs text-muted">esc</kbd>
        </div>
        <ul className="max-h-[46dvh] overflow-y-auto p-2" role="listbox" aria-label="Commands">
          {items.map((i) => (
            <li key={i.href + i.label}><button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-surface2"
              onClick={() => { onClose(); router.push(i.href); }}>
              <span className="text-xs uppercase tracking-wide text-muted">{i.hint}</span>{i.label}<ChevronRight className="ms-auto h-4 w-4 text-muted flip-rtl" /></button></li>
          ))}
          {q.length > 3 && <li><button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-accent hover:bg-surface2" onClick={nlSearch}>
            <Bot className="h-4 w-4" /> Natural-language search: “{q}”</button></li>}
        </ul>
        {nl && <p className="border-t border-line px-4 py-3 text-sm text-muted" role="status">{nl}</p>}
      </div>
    </div>
  );
}

export interface OnboardingItem { label: string; done: boolean; href: string }
export function DashboardShell({ children, orgName, suspended, pendingApprovals, onboarding }: {
  children: ReactNode; orgName: string; suspended: boolean; pendingApprovals: number; onboarding: OnboardingItem[];
}) {
  const pathname = usePathname();
  const { lang } = useLang();
  const [palette, setPalette] = useState(false);
  const [showOnboard, setShowOnboard] = useState(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((v) => !v); } };
    document.addEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is external state
    setShowOnboard(localStorage.getItem("ai-onboard-hidden") !== "1");
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const doneCount = onboarding.filter((o) => o.done).length;
  const isActive = (href: string) => href === "/dashboard" ? pathname === href : pathname.startsWith(href);
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1440px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-[99] focus:bg-surface focus:p-3">Skip to content</a>
      {/* Sidebar (desktop) */}
      <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-line bg-surface/60 p-4 lg:flex" aria-label="Primary">
        <div className="px-2 py-2"><Logo /></div>
        <p className="px-2 pb-3 text-xs text-muted">{orgName}</p>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition", isActive(n.href) ? "grad text-white shadow-[var(--shadow)]" : "text-muted hover:bg-surface2 hover:text-ink")}>
              <n.icon className="h-[18px] w-[18px]" aria-hidden />{t(lang, n.key)}
              {n.key === "approvals" && pendingApprovals > 0 && <span className="ms-auto rounded-full bg-[var(--warn-bg)] px-2 py-0.5 text-xs font-bold text-[var(--warn)]">{pendingApprovals}</span>}
            </Link>
          ))}
        </nav>
        {showOnboard && doneCount < onboarding.length && (
          <div className="card mt-5 p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[13px] font-semibold">Getting started · {doneCount}/{onboarding.length}</p>
              <button aria-label="Dismiss onboarding" onClick={() => { setShowOnboard(false); localStorage.setItem("ai-onboard-hidden", "1"); }}><X className="h-4 w-4 text-muted" /></button>
            </div>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-valuenow={doneCount} aria-valuemax={onboarding.length}>
              <div className="grad h-full rounded-full transition-all" style={{ width: `${(doneCount / onboarding.length) * 100}%` }} />
            </div>
            <ul className="space-y-1.5">
              {onboarding.map((o) => (
                <li key={o.label}><Link href={o.href} className={cn("flex items-center gap-2 text-[13px]", o.done ? "text-muted line-through" : "hover:text-accent")}>
                  <span className={cn("flex h-4.5 w-4.5 items-center justify-center rounded-full border", o.done ? "grad border-transparent text-white" : "border-line")}>{o.done && <Check className="h-3 w-3" />}</span>{o.label}</Link></li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-auto flex items-center gap-2 rounded-2xl bg-surface2 px-3 py-2.5 text-[13px]" role="status">
          <span className={cn("h-2.5 w-2.5 rounded-full", suspended ? "bg-[var(--bad)]" : "pulse-dot bg-[var(--good)]")} aria-hidden />
          {suspended ? t(lang, "killSwitchOn") : `${t(lang, "agentActivity")}: live`}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print glass safe-top sticky top-0 z-40 flex items-center gap-2 border-b border-line px-4 py-3 sm:px-6">
          <span className="lg:hidden"><Logo compact /></span>
          <button onClick={() => setPalette(true)} aria-label="Open command palette"
            className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-left text-sm text-muted sm:max-w-md">
            <Search className="h-4 w-4 shrink-0" /><span className="truncate">{t(lang, "search")}</span>
            <kbd className="ms-auto hidden rounded-md border border-line px-1.5 text-xs sm:block">⌘K</kbd>
          </button>
          <span className="ms-auto hidden items-center gap-2 text-[13px] text-muted md:flex" role="status">
            <span className={cn("h-2.5 w-2.5 rounded-full", suspended ? "bg-[var(--bad)]" : "pulse-dot bg-[var(--good)]")} aria-hidden />
            {suspended ? "Agents suspended" : "Agent activity live"}
          </span>
          <LangToggle /><ThemeToggle />
          <Link href="/dashboard/invoices/new" className="grad inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-white shadow-[var(--shadow)]">
            <Plus className="h-4 w-4" />{t(lang, "newInvoice")}</Link>
        </header>
        <div className="no-print border-b border-line bg-[var(--warn-bg)] px-4 py-2 text-center text-[13px] font-medium text-[var(--warn)]" role="note">
          {t(lang, "demoMode")}
        </div>
        {suspended && (
          <div className="no-print flex items-center justify-center gap-2 bg-[var(--bad-bg)] px-4 py-2 text-center text-[13px] font-semibold text-[var(--bad)]" role="alert">
            <ShieldAlert className="h-4 w-4" />{t(lang, "killSwitchOn")} — agents cannot act until you re-enable them in Connect AI.
          </div>
        )}
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:pb-10">{children}</main>
      </div>

      {/* Bottom nav (mobile) */}
      <nav aria-label="Primary mobile" className="no-print glass safe-bottom fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-line px-1 py-1.5 lg:hidden">
        {NAV.slice(0, 5).map((n) => (
          <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined}
            className={cn("relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium", isActive(n.href) ? "text-accent" : "text-muted")}>
            <n.icon className="h-5 w-5" aria-hidden />{t(lang, n.key)}
            {n.key === "approvals" && pendingApprovals > 0 && <span className="absolute right-1 top-0 rounded-full bg-[var(--warn)] px-1.5 text-[10px] font-bold text-white">{pendingApprovals}</span>}
          </Link>
        ))}
        <Link href="/dashboard/settings" className={cn("flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium", isActive("/dashboard/settings") ? "text-accent" : "text-muted")}>
          <Settings className="h-5 w-5" aria-hidden />{t(lang, "settings")}</Link>
      </nav>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
