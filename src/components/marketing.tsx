"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { Logo, ThemeToggle, LangToggle } from "./shell";

const LINKS = [["/pricing", "Pricing"], ["/compare", "Compare"], ["/docs/api", "API docs"], ["/changelog", "Changelog"], ["/status", "Status"]] as const;
export function MarketingShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-[99] focus:bg-surface focus:p-3">Skip to content</a>
      <header className="glass safe-top sticky top-0 z-40 border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <nav aria-label="Marketing" className="ms-6 hidden items-center gap-5 text-sm font-medium text-muted md:flex">
            {LINKS.map(([h, l]) => <Link key={h} href={h} className="hover:text-ink">{l}</Link>)}
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <LangToggle /><ThemeToggle />
            <Link href="/login" className="hidden rounded-xl px-3.5 py-2 text-sm font-medium text-muted hover:text-ink sm:block">Sign in</Link>
            <Link href="/dashboard" className="grad rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow)]">Try live demo</Link>
            <button className="rounded-xl p-2 text-muted md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          </div>
        </div>
        {open && <nav aria-label="Marketing mobile" className="flex flex-col gap-1 border-t border-line px-4 py-3 md:hidden">
          {LINKS.map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="rounded-lg px-2 py-2 text-sm font-medium text-muted">{l}</Link>)}
          <Link href="/login" className="rounded-lg px-2 py-2 text-sm font-medium text-muted">Sign in</Link>
        </nav>}
      </header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-4 sm:px-6">
          <div className="sm:col-span-2">
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-muted">Headless invoicing for the agent era. Your AI drafts, you approve what matters, everything is audited. Built by Hamid Raza · FrontFlow Labs.</p>
            <p className="mt-2 text-[13px] text-muted">Demo data is seeded sample data and resets periodically — it is not real billing.</p>
          </div>
          <nav aria-label="Product" className="flex flex-col gap-2 text-sm text-muted">
            <p className="font-semibold text-ink">Product</p>
            <Link href="/dashboard">Live demo</Link><Link href="/pricing">Pricing</Link><Link href="/compare">Compare</Link><Link href="/design">Design system</Link>
          </nav>
          <nav aria-label="Company" className="flex flex-col gap-2 text-sm text-muted">
            <p className="font-semibold text-ink">Company</p>
            <Link href="/changelog">Changelog</Link><Link href="/status">Status</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/docs/api">API docs</Link>
          </nav>
        </div>
        <p className="border-t border-line py-4 text-center text-[13px] text-muted">© {new Date().getFullYear()} AgentInvoice · EN / اردو · Made in Pakistan</p>
      </footer>
    </div>
  );
}
export function MarketingPage({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <MarketingShell>
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
        {sub && <p className="mt-3 max-w-2xl text-lg text-muted">{sub}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </MarketingShell>
  );
}
