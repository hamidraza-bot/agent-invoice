import Link from "next/link";
import { ArrowRight, GitBranch, ShieldCheck, Sparkles } from "lucide-react";
import { MarketingShell } from "@/components/marketing";

export const metadata = { title: "Sign in" };
export default function LoginPage() {
  const githubEnabled = Boolean(process.env.AUTH_GITHUB_ID);
  return (
    <MarketingShell>
      <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
        <div className="card p-8 text-center shadow-[var(--shadow-lg)]">
          <h1 className="text-2xl font-bold tracking-tight">Welcome to AgentInvoice</h1>
          <p className="mt-2 text-sm text-muted">Sign in to your workspace — or jump straight into the seeded demo, no account needed.</p>
          <div className="mt-7 space-y-3">
            {githubEnabled ? (
              // eslint-disable-next-line @next/next/no-html-link-for-pages -- Auth.js sign-in needs a full navigation
              <a href="/api/auth/signin/github" className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#14142b] px-5 py-3.5 font-semibold text-white dark:bg-white dark:text-[#14142b]">
                <GitBranch className="h-5 w-5" />Continue with GitHub</a>
            ) : (
              <p className="rounded-2xl border border-dashed border-line px-5 py-3.5 text-sm text-muted">
                <GitBranch className="me-2 inline h-4 w-4" />GitHub sign-in (Auth.js) activates when <code>AUTH_GITHUB_ID</code> is configured — env-gated, not faked.
              </p>
            )}
            <Link href="/dashboard" className="grad flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-semibold text-white shadow-[var(--shadow)]">
              <Sparkles className="h-4 w-4" />Demo mode — one click, no login<ArrowRight className="h-4 w-4 flip-rtl" /></Link>
          </div>
          <p className="mt-6 flex items-start justify-center gap-1.5 text-[13px] text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--good)]" />
            Demo data is seeded sample data and resets periodically. Nothing in demo mode charges anyone.
          </p>
        </div>
      </div>
    </MarketingShell>
  );
}
