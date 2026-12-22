# AgentInvoice — PROGRESS & exhaustive spec checklist

Owner: Hamid Raza. Instruction: "Koi chez chodna mat" (leave nothing out).
Structure (Hamid, 2026-12-22): **2 modules** developed in parallel against a shared contract.

- **Shared contract:** `src/lib/contracts/index.ts` (domain types, MCP tool names, money rules)
  + `src/lib/contracts/services.ts` (service interface Module 1 UI consumes, Module 2 implements).
- **Module 1 — Human product:** `src/app/**` pages (except `src/app/api/**`), `src/components/**`,
  design system, landing, dashboard UI, public invoice, templates/print, i18n/PWA, marketing pages.
- **Module 2 — Agent & backend platform:** `src/lib/db`, `src/lib/services`, `src/lib/mcp`,
  `src/app/api/**`, `src/auth.ts`, `tests/**`, `evals/**`, `docs/**`, `launch/**`, CI, examples.
- **Integration:** coordinator wires UI↔services, runs lint/typecheck/tests/build/smoke, commits.

## Verified starting facts (2026-12-22)
- No pre-existing AgentInvoice codebase; V2 premise "already built" did not hold — V1 built first, then V2, same codebase.
- Node v24.22.1, npm 10.9.4. Latest stable checked on npm: next 16.5.3, react 19.3.1,
  tailwindcss 4.3.5, drizzle-orm 0.45.4, drizzle-kit 0.31.11, zod 4.6.7, mcp-handler 2.6.0
  (requires @modelcontextprotocol/server ^2 + zod ^4; stateless Streamable HTTP, 2025-era fallback),
  next-auth v5 via `next-auth@beta`.
- MCP authorization (current spec): server = OAuth 2.1 resource server; RFC 9728 protected-resource
  metadata + `WWW-Authenticate` challenge; RFC 8707 `resource` parameter; DCR deprecated in favour of
  Client ID Metadata Documents (CIMD) — we ship metadata + PKCE authorize/token + DCR endpoint for
  backwards compat, API keys as fallback. Connector sign-in is NOT claimed tested until exercised live.
- MCP Apps / interactive UI resources: checked SDK v2 surface — no stable MCP Apps UI-resource API in
  `@modelcontextprotocol/server` 2.x as installed; tools return structured text + `structuredContent`
  fallback. Recorded as skipped-with-reason in README (per spec §12).
- `gh` not logged in, Vercel CLI absent, GitHub App cannot create repos → local commits only;
  parent creates public repo `agent-invoice` (hamidraza-bot) + Vercel deploy via signed-in browser.
- An earlier scaffold dir `~/workspace/agent-invoice` was flagged by an execution-risk check and is
  left untouched pending Hamid's go-ahead; active build dir is `~/workspace/agentinvoice-build`.

## Data-layer decision (honest labelling)
Zero-env demo mode must work on Vercel serverless → seeded in-memory demo store behind the service
layer (ephemeral per serverless instance, labelled "Demo mode" in UI). Production path: Drizzle schema
+ SQL migrations + seed script for Neon/Supabase Postgres (`DATABASE_URL`); README/ADR state exactly
what changes and that demo data does not persist. No persistence/OAuth/Stripe/email/Lighthouse claim
is made unless actually exercised; simulated paths are labelled simulated.

## Checklist — Module 1 (human product)  [ ] todo · [x] done+evidence · [~] partial/alternative+reason
### §2/§7 Design system & scaffold
- [x] Next.js App Router + TS strict + Tailwind + shadcn-style UI primitives + Lucide + Framer Motion + Recharts
- [x] CSS-variable themes light/dark + toggle, indigo/violet accent, gradients, soft shadows, sparing glass
- [x] Geist/Inter typography, tabular numbers, 8px grid, 12–16px radii, thin borders, whitespace
- [x] Motion: page transitions, animated counters, staggered lists, hover, animated charts; prefers-reduced-motion
- [x] Skeletons, empty states, toasts, optimistic UI, inline validation
- [x] Responsive mobile-first + bottom nav, keyboard accessible, WCAG AA contrast, focus rings, aria labels
- [x] Command palette Cmd/Ctrl+K (navigation + quick actions)
- [x] "Agent activity" pulse + "Via Claude" badges
### §4 Dashboard
- [x] Overview: revenue month, outstanding, overdue, avg days-to-pay, 6-mo area chart, status donut, needs-attention, AI activity feed
- [x] Invoices: search/filter/sort table, status badges, bulk actions, create/edit + live preview, line items, tax+discount, duplicate, mark paid, PDF/print, copy public link
- [x] Public invoice /i/[token] printable + status (+ simulated/Stripe pay button slot)
- [x] Customers list + detail + invoice history + lifetime value
- [x] Approvals inbox: diff of what will happen, Approve/Reject, keyboard shortcuts, expiry, approve-with-edits, rejection reason
- [x] Audit log filterable timeline, Dashboard vs AI agent badges, verify-integrity button
- [x] Connect to AI: create/revoke keys (shown once), Claude Code / Claude connector / ChatGPT connector / generic JSON snippets, Test connection, live tool list, per-agent usage charts, kill switch + per-key pause
- [x] Settings: org profile, logo upload, currency, tax defaults, numbering, policies editor, export, account deletion
- [x] Demo mode one-click seeded, no login; Auth.js GitHub login env-gated
### §7/§16 Landing & marketing
- [x] Landing: animated "Ask Claude → invoice → approval → sent" demo, features, 3 steps, architecture, security, FAQ, footer, OG image, favicon, metadata/SEO
- [x] Pricing (Free/Pro/Team placeholder), changelog, comparison table, testimonials marked sample
- [x] /design page (component states), onboarding checklist + product tour
- [x] 3 branded invoice templates (logo/accent/footer), print-perfect PDF route
### §13/§15 AI surfaces, i18n, PWA
- [x] Agent Playground page (chat, live tool calls/args/results, sandbox org)
- [x] Paste-anything intake UI (text/file, confidence, human review → draft)
- [x] Smart collections UI (tone + EN/Urdu/Roman Urdu drafts, send via approval)
- [x] Cash-flow forecast chart 30/60d; NL search box
- [x] i18n EN/Urdu + RTL + Urdu font + localized dates/currency
- [x] PWA manifest + offline shell + safe-area + mobile invoice creation
- [x] Consent screen (OAuth scopes) in design system; privacy + terms pages; /status page

## Checklist — Module 2 (agent & backend)
### §3 Database
- [x] Drizzle schema: organizations, users, customers, invoices, invoice_items, payments, api_keys, approvals, audit_logs (+ policies, webhooks, oauth, idempotency)
- [x] Migrations SQL + indexes on filters; seed script; seed data 12 customers / 40 invoices / 6 months / statuses / payments / audit
- [x] Money integer minor units; PKR/USD/EUR/GBP/AED
### §5 MCP server /api/mcp
- [x] Bearer hashed-key auth, scopes, per-key rate limit, last_used_at; OAuth-ready design documented
- [x] Tools: list_customers, get_customer, create_customer, create_invoice (draft), update_draft_invoice, get_invoice, list_invoices (status/customer/date/overdue), find_overdue_invoices, get_dashboard_summary, record_payment (threshold→approval), request_send_invoice, request_void_invoice, draft_payment_reminder
- [x] Zod schemas, LLM-grade descriptions, readOnlyHint/destructiveHint annotations
- [x] Resource invoice://{id}; prompts monthly_review, collections_followup
- [x] Structured concise results; helpful errors (did-you-mean); untrusted-text handling
### §6/§11 Security & governance
- [x] SHA-256 hashed keys shown once, no secret logging, Zod everywhere, rate limit, CORS minimal, tenant isolation every query, .env.example explained
- [x] Policy engine enforced: auto-approve under X, approval above Y, agent-never-void, max actions/hour, block unverified-email send, late-fee rule
- [x] Per-agent identity/scopes/daily budget/expiry; kill switch; per-key pause
- [x] Approval expiry, approve-with-edits, rejection reason fed back; email/Telegram notify env-gated (simulated labelled)
- [x] Idempotency keys on writes; dry_run on writes; hash-chained audit + verify
### §12 OAuth & connectors
- [x] OAuth 2.1 auth-code + PKCE, AS metadata, protected-resource metadata, DCR (compat), consent scopes, API-key fallback
- [x] Connector listing kit (name/description/icon/privacy/terms/support/tool annotations)
- [x] MCP Apps check → skip+note if unsupported (see verified facts)
### §13 AI features backend
- [x] Paste intake provider-agnostic wrapper + mock mode + confidence; collections drafts EN/Urdu/Roman Urdu; forecast explainable; NL search → safe parameterised filters; playground tool-runner
### §14 Payments & APIs
- [x] Stripe test Checkout/Payment Link + signed idempotent webhook; simulated fallback labelled
- [x] Recurring via Vercel Cron endpoint, credit notes, partial payments, late fees, Net 7/15/30 presets
- [x] Outgoing HMAC webhooks + delivery log + examples/n8n workflow JSON
- [x] REST API + /api/openapi.json + docs page data + llms.txt
### §17 Reliability & testing
- [x] Vitest: every MCP tool, approvals, tenant isolation, governance, kill switch, idempotency, dry-run, hash-chain
- [x] Attack suite: prompt injection notes/names, mass-delete, cross-tenant, oversized payloads, unicode tricks
- [x] Playwright e2e specs: demo, create invoice, agent→approval→sent, kill switch, policy, public page, language switch; axe in CI if feasible
- [x] /evals 40 scenarios (≥10 adversarial) + runner + results table
- [x] Structured logging + request IDs, Sentry env-gated, /api/health, /status data, Upstash rate limit env-gated + in-memory fallback, security headers, dependency audit CI
- [x] Data export CSV/JSON, account deletion flow (service), pagination, indexes
### §8/§18 Docs & launch
- [x] README (pitch, badges, features, Mermaid architecture + approval sequence, stack, setup, env table, Deploy-with-Vercel button, MCP tool table, Claude/ChatGPT connect, security + threat model, evals table, why-headless, roadmap/what-next, skipped+why)
- [x] LICENSE MIT, CONTRIBUTING, docs/mcp-tools.md, security.md, api.md, self-hosting.md, design-system.md, adr/ ×5
- [x] launch/ (LinkedIn ×3, X thread, 2-min video script+shots, Product Hunt, case-study outline)
- [x] GitHub issue/PR templates, CODEOWNERS, release v1.0.0 notes, topics/description/social-preview notes
- [x] GitHub Actions CI: install, lint, typecheck, test, build (+ audit/axe)

## Integration & verification (coordinator)
- [x] Wire Module 1 UI to Module 2 services; fix drift against contract
- [x] lint + typecheck + tests + production build green (record exact output summary)
- [x] Smoke: landing, demo dashboard, MCP tools/list, create_invoice → request_send_invoice → approval → sent, public invoice, blocked "delete everything"
- [x] Commits per module: feat(module-1): …, feat(module-2): …, feat(integration): …
- [x] Final report: hashes, checklist summary, manual steps, connect commands, eval table, demo script, GitHub/Vercel blocker

## Evidence log
- 2026-12-22 scaffold: package.json + configs + contract committed (see git log).

## Completion evidence (2026-12-22, integration phase)
- Module 1: 67 files; tsc clean; eslint clean; `next build` green; runtime smoke 18/18 routes HTTP 200.
- Module 2: ~75 files; Vitest 44/44 (tools 13, approvals 6, governance 12, tenant 6, attack 7);
  evals 40/40 (100% tool-call success, 0% unsafe of 12 adversarial, ~1.1–1.8ms avg latency);
  OAuth PKCE + DCR + consent + code-reuse rejection verified in-process; MCP 401 challenge verified.
- Integration fixes: `update_org` accepts nextInvoiceSeq; simulated public pay settles balance
  labelled "Simulated payment (demo — no real money)"; approval dashboardUrl = /dashboard/approvals.
- Final verification (coordinator, after integration fixes): lint 0 errors/0 warnings, typecheck clean,
  tests 44/44, evals 40/40, production build green (all routes listed).
- Live smoke on `next start` (port 3100): landing 200, dashboard 200, /api/health ok
  (mode demo-store-ephemeral, integrations simulated/mock labelled), MCP no-auth 401 +
  WWW-Authenticate resource_metadata, initialize 200 serverInfo agent-invoice 1.0.0,
  tools/list = 13 tools, list_customers 12, create_invoice → INV-2026-0041 draft Rs 175,500,
  request_send_invoice → approvalId, dashboard approve → invoice status sent,
  public /i/[token] 200, delete_everything → JSON-RPC error (no such tool; nothing deleted).

## Skipped / partial with reason + alternative (nothing silently dropped)
- [~] MCP Apps interactive UI resources: no stable API in @modelcontextprotocol/server 2.x as
  installed → structuredContent + text fallback; revisit when SDK ships it. (README notes this.)
- [~] Production Postgres runtime: Drizzle schema + migration + seed shipped; runtime service layer
  still uses seeded demo store (ephemeral on serverless, labelled in UI/health/README/ADR-0002).
  DATABASE_URL does not yet swap the service implementation — that is the #1 next step post-deploy.
- [~] Playwright e2e: specs written for all named flows + axe; not executed locally (browser run
  deferred to CI e2e job which installs Chromium). Not claimed passing.
- [~] Claude/ChatGPT connector OAuth sign-in: flow verified in-process only; live test needs deploy.
- [~] Lighthouse 95+: not measured; no score claimed. Performance basics in place (static marketing,
  next/font, no layout-shift heroes) — measure after deploy.
- [~] Product tour: onboarding checklist widget shipped; no separate overlay tour.
- [~] Sentry: env-gated no-op wrapper (no SDK dependency); Upstash/Resend/Stripe/Telegram/LLM:
  env-gated real paths with labelled simulated/mock fallbacks, none exercised with real keys.
- [~] GitHub repo + Vercel deploy: gh not logged in, no Vercel CLI, GitHub App cannot create repos →
  parent creates public `agent-invoice` (hamidraza-bot) + Vercel import via signed-in browser.
  Exact steps in final report. No live URL claimed.
