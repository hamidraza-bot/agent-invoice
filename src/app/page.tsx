import Link from "next/link";
import { ArrowRight, Bot, Check, FileText, HandCoins, Languages, PlugZap, ScrollText, ShieldCheck, Sparkles, Wallet, Zap } from "lucide-react";
import { MarketingShell } from "@/components/marketing";
import { LandingDemo } from "@/components/landing-demo";

const FEATURES = [
  { icon: PlugZap, title: "MCP-native", body: "13 typed tools for Claude, ChatGPT and any MCP client — list, draft, request-send, record payments, chase overdue." },
  { icon: ShieldCheck, title: "Human approvals", body: "Sending, voiding and large payments wait for your one-tap approval. Approve with edits, or reject with a reason the agent learns from." },
  { icon: ScrollText, title: "Hash-chained audit", body: "Every human and agent action is logged and tamper-evident. Verify the chain in one click." },
  { icon: Zap, title: "Kill switch & budgets", body: "Per-agent identity, scopes, daily action budgets, expiry — and one big red button that stops all agents instantly." },
  { icon: HandCoins, title: "Collections that speak your language", body: "Overdue drafts in English, Urdu and Roman Urdu, tuned friendly → firm → final. Sent only after your approval." },
  { icon: Languages, title: "EN / اردو + RTL", body: "Full Urdu interface with Nastaliq type, PKR/USD/EUR/GBP/AED, localized dates and numbers." },
  { icon: Wallet, title: "Payments & partials", body: "Record partial payments, credit notes, recurring invoices, Net 7/15/30 terms, late-fee policy." },
  { icon: Bot, title: "Playground & intake", body: "Try tool calls in a sandbox, or paste a WhatsApp thread and review an extracted draft with confidence scores." },
];
const FAQ = [
  ["Do I need to install anything?", "No. Open the live demo — seeded sample data, no login. To connect Claude, copy one command from Connect AI; Claude Code, Claude custom connectors and ChatGPT developer mode are all supported."],
  ["Can the agent send invoices without me?", "Only if your policies allow it. By default, sends, voids and large payments require your approval. You can auto-approve small payments, cap agent actions per hour, or forbid an agent from voiding — ever."],
  ["What if an agent goes rogue?", "Hit the kill switch: all agent keys stop instantly. Keys are SHA-256 hashed, scoped, budgeted and expirable, and every action is in the hash-chained audit log."],
  ["Is the demo data real?", "No — the demo org is seeded sample data (labelled Demo mode) and resets periodically. Simulated email/payment paths are labelled simulated wherever they appear."],
  ["Which currencies and languages?", "PKR, USD, EUR, GBP and AED with integer minor-unit money (no float rounding). Interface in English and Urdu (RTL), collection drafts also in Roman Urdu."],
];
export default function Landing() {
  return (
    <MarketingShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60" style={{ background: "radial-gradient(60% 50% at 50% 0%, rgba(124,58,237,.22), transparent 70%)" }} />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          <p className="mx-auto w-fit rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-muted">
            <Sparkles className="me-1.5 inline h-3.5 w-3.5 text-accent" />Headless invoicing · MCP server included
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Ask Claude. <span className="grad-text">Approve.</span> Get paid.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
            AgentInvoice is invoicing your AI agent can run over MCP — drafting, chasing and recording —
            while risky actions wait for your one-tap approval. Built for freelancers and small teams, in English and اردو.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard" className="grad inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 font-semibold text-white shadow-[var(--shadow-lg)]">
              Try the live demo — no login<ArrowRight className="h-4 w-4 flip-rtl" /></Link>
            <Link href="/dashboard/connect" className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-6 py-3.5 font-semibold">
              <PlugZap className="h-4 w-4 text-accent" />Connect your agent</Link>
          </div>
          <p className="mt-4 text-[13px] text-muted">Demo mode is seeded sample data · Simulated paths are labelled · No card required</p>
          <div className="mt-12 text-left"><LandingDemo /></div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="features">
        <h2 id="features" className="text-center text-3xl font-bold tracking-tight">Everything invoicing needs. <span className="grad-text">Nothing an agent can abuse.</span></h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <article key={f.title} className="card p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)]">
              <span className="grad flex h-10 w-10 items-center justify-center rounded-xl text-white"><f.icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-line bg-surface/60" aria-labelledby="how">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 id="how" className="text-center text-3xl font-bold tracking-tight">How it works</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              ["1", "Connect an agent", "Create a scoped API key in Connect AI and paste one command into Claude Code — or add the connector URL in Claude / ChatGPT."],
              ["2", "Agent drafts, you approve", "Drafts are free. Sends, voids and big payments become approval cards with a clear summary, expiry and edit-before-approve."],
              ["3", "Get paid, stay in control", "Public invoice links, partial payments, Urdu/English reminders, forecast — and a kill switch if anything looks wrong."],
            ].map(([n, title, body]) => (
              <li key={n} className="card p-6">
                <span className="grad flex h-10 w-10 items-center justify-center rounded-full font-bold text-white">{n}</span>
                <h3 className="mt-4 font-semibold">{title}</h3><p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
              </li>
            ))}
          </ol>
          {/* Architecture */}
          <div className="card mt-10 p-6" aria-label="Architecture diagram">
            <h3 className="font-semibold">Architecture</h3>
            <div className="mt-5 flex flex-col items-stretch justify-center gap-3 text-center text-sm md:flex-row md:items-center">
              {[
                ["Claude / ChatGPT / MCP client", "13 typed tools"],
                ["MCP server /api/mcp", "hashed keys · scopes · rate limits"],
                ["Policy engine", "approvals · budgets · kill switch"],
                ["Service layer", "tenant-isolated · idempotent · dry-run"],
                ["Dashboard + audit", "hash-chained log · you approve"],
              ].map(([a, b], i, arr) => (
                <div key={a} className="flex flex-col items-center gap-3 md:flex-row">
                  <div className={`rounded-2xl border px-4 py-3 ${i === 2 ? "grad border-transparent text-white" : "border-line bg-surface2/60"}`}>
                    <p className="font-semibold">{a}</p><p className={`mt-0.5 text-xs ${i === 2 ? "text-white/85" : "text-muted"}`}>{b}</p>
                  </div>
                  {i < arr.length - 1 && <ArrowRight className="h-4 w-4 rotate-90 text-muted md:rotate-0 flip-rtl" aria-hidden />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Security + governance */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-16 sm:px-6 md:grid-cols-2" aria-label="Security and governance">
        <article className="card p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold"><ShieldCheck className="h-5 w-5 text-accent" />Security, honestly labelled</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {["API keys shown once, stored as SHA-256 hashes — never logged", "OAuth 2.1 + PKCE connector sign-in, API-key fallback", "Tenant isolation on every query; untrusted text treated as data, not instructions", "Simulated email/payment paths are labelled simulated — never dressed up as live"].map((x) => (
              <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--good)]" />{x}</li>
            ))}
          </ul>
        </article>
        <article className="card p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold"><FileText className="h-5 w-5 text-accent" />Governance you set</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {["Auto-approve payments under an amount you choose; approval above it", "“This agent may never void” and max-actions-per-hour rules", "Block sending to unverified emails; late-fee policy", "Approval expiry + rejection reasons fed back to the agent"].map((x) => (
              <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--good)]" />{x}</li>
            ))}
          </ul>
          <Link href="/dashboard/settings" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">See the policy editor<ArrowRight className="h-4 w-4 flip-rtl" /></Link>
        </article>
      </section>

      {/* Pricing teaser + sample testimonials */}
      <section className="border-y border-line bg-surface/60" aria-labelledby="pricing-teaser">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 id="pricing-teaser" className="text-3xl font-bold tracking-tight">Free to start. <span className="grad-text">Priced for freelancers.</span></h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">Free tier for solo invoicing with one agent; Pro adds approvals, policies and collections; Team adds seats and webhooks.</p>
          <Link href="/pricing" className="grad mt-7 inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-semibold text-white shadow-[var(--shadow)]">See pricing<ArrowRight className="h-4 w-4 flip-rtl" /></Link>
          <div className="mt-12 grid gap-4 text-left md:grid-cols-3">
            {[
              ["“Claude drafts my invoices from chat; I just tap approve. The audit log is what sold me.”", "Sample testimonial — Ayesha, freelance designer (illustrative)"],
              ["“Urdu reminders for local clients, English for international. Collections finally feel polite and firm.”", "Sample testimonial — Bilal, agency owner (illustrative)"],
              ["“Kill switch + per-agent budgets. My agent works hard and still can't surprise me.”", "Sample testimonial — Sara, consultant (illustrative)"],
            ].map(([q, a]) => (
              <figure key={a} className="card p-5">
                <blockquote className="text-sm leading-relaxed">{q}</blockquote>
                <figcaption className="mt-3 text-[13px] text-muted">{a}</figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Testimonials above are marked sample/illustrative — not real customer quotes.</p>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6" aria-labelledby="faq">
        <h2 id="faq" className="text-center text-3xl font-bold tracking-tight">Frequently asked questions</h2>
        <div className="mt-8 space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="card group p-5">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">{q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
        <div className="grad mt-12 rounded-3xl p-8 text-center text-white shadow-[var(--shadow-lg)]">
          <h2 className="text-2xl font-bold">Your next invoice is one sentence away.</h2>
          <p className="mx-auto mt-2 max-w-md text-white/85">Open the demo, approve an agent&rsquo;s request, then connect Claude in under a minute.</p>
          <Link href="/dashboard" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 font-semibold text-indigo-700">Open live demo<ArrowRight className="h-4 w-4 flip-rtl" /></Link>
        </div>
      </section>
    </MarketingShell>
  );
}
