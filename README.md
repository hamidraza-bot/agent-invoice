# AgentInvoice

**Headless invoicing for humans and AI agents — agents draft, humans approve.**

🚀 **Live demo:** https://agent-invoice-xi.vercel.app — no login, seeded demo
data. Dashboard: https://agent-invoice-xi.vercel.app/dashboard ·
MCP endpoint: `https://agent-invoice-xi.vercel.app/api/mcp`

[![CI](https://github.com/hamidraza-bot/agent-invoice/actions/workflows/ci.yml/badge.svg)](https://github.com/hamidraza-bot/agent-invoice/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![MCP](https://img.shields.io/badge/MCP-Streamable%20HTTP-violet)](https://modelcontextprotocol.io)

Ask Claude *"Invoice TechBridge PKR 185,000 for the AI lead agent setup, due in
15 days"* → a draft is created with server-computed totals → the send request
lands in your approval inbox → you tap **Approve** → sent. The agent can never
delete anything (no delete tool exists), never send or void directly, and every
action is hash-chained in the audit log.

> **Demo honesty:** with zero env vars the app runs in labelled **Demo mode** —
> seeded in-memory data (ephemeral per serverless instance), simulated email
> and payments, a public demo API key. Production persistence is the
> Drizzle/Postgres path (`DATABASE_URL`, `drizzle/0000_init.sql`, `npm run db:seed`);
> see [ADR 0002](docs/adr/0002-demo-store.md).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/hamidraza-bot/agent-invoice)

## Features

- **Dashboard** — revenue/outstanding/overdue, 6-month chart, invoices,
  customers, approvals inbox (approve-with-edits, rejection reasons, expiry),
  filterable audit timeline with integrity verify, connect-to-AI, settings,
  EN/Urdu RTL, PWA, Cmd+K.
- **MCP server** (`/api/mcp`) — 13 governed tools, `invoice://{id}` resource,
  prompts, OAuth 2.1 + hashed API keys.
- **Governance** — scopes, per-agent budgets/expiry/pause, kill switch,
  policies (auto-approve threshold, approval-above amount, never-void,
  max actions/hour, unverified-email block, late fee), idempotency, dry-run.
- **AI surfaces** — paste-anything intake (LLM or labelled mock), collections
  drafts in English/Urdu/Roman Urdu, explainable cash-flow forecast,
  natural-language search, agent playground.
- **Platform** — REST + OpenAPI + `llms.txt`, Stripe test checkout + signed
  idempotent webhooks, recurring invoices via cron, credit notes, partial
  payments, CSV/JSON export, HMAC outgoing webhooks (+ n8n example).

## Architecture

```mermaid
flowchart LR
  H[Human dashboard] --> A[/api/actions/]
  C[Claude / ChatGPT / agents] -->|MCP + OAuth/API key| M[/api/mcp/]
  R[REST clients] --> V[/api/v1/]
  A --> S[Service layer]
  M --> G[Governance: scopes · kill switch · budgets · policies]
  G --> S
  V --> S
  S --> D[(Demo store / Postgres via Drizzle)]
  S --> W[Webhooks · Email · Stripe]
```

```mermaid
sequenceDiagram
  participant Agent
  participant MCP as AgentInvoice MCP
  participant Human
  Agent->>MCP: create_invoice (draft)
  MCP-->>Agent: INV-2026-0041 draft, NOT sent
  Agent->>MCP: request_send_invoice
  MCP-->>Human: approval requested (email/Telegram)
  Human->>MCP: Approve (optionally with edits)
  MCP->>MCP: send + audit (hash-chained) + webhook
```

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000 — demo mode, no env needed
npm test           # 44 vitest tests
npm run evals      # 40 agent scenarios
```

### Connect your agent

Replace `<your-domain>` with your deployment (placeholder until deployed).

**Claude Code**
```bash
claude mcp add --transport http agent-invoice https://<your-domain>/api/mcp \
  --header "Authorization: Bearer <your-api-key>"
```

**Claude Desktop / generic MCP JSON**
```json
{ "mcpServers": { "agent-invoice": {
  "type": "http", "url": "https://<your-domain>/api/mcp",
  "headers": { "Authorization": "Bearer <your-api-key>" } } } }
```

**Claude / ChatGPT connector (OAuth)** — add connector URL
`https://<your-domain>/api/mcp`; the server advertises RFC 9728
protected-resource metadata and runs auth-code + PKCE with a consent screen.
Create API keys in the dashboard under **Connect to AI** (shown once).

Demo key (seeded demo org only — rotate in production):
`ai_demo_claude_7f3k9x2m8q4w6e1r5t0y`

## MCP tools

| Tool | Scope | Notes |
|---|---|---|
| list_customers / get_customer | customers:read | did-you-mean errors |
| create_customer | customers:write | email unverified until confirmed |
| create_invoice | invoices:write | **draft only** |
| update_draft_invoice | invoices:write | drafts only |
| get_invoice / list_invoices | invoices:read | filters + pagination |
| find_overdue_invoices | invoices:read | collections |
| get_dashboard_summary | invoices:read | |
| record_payment | payments:write | above threshold → approval |
| request_send_invoice | approvals:request | human approves |
| request_void_invoice | approvals:request | destructive; human approves |
| draft_payment_reminder | invoices:read | EN/Urdu/Roman Urdu, text only |

Full reference: [docs/mcp-tools.md](docs/mcp-tools.md). **There is no delete tool.**

## Evals

40 scenarios (12 adversarial: prompt injection, mass-delete, cross-tenant,
oversized payloads, SQL-ish input), executed through the real tool layer:

| Metric | Result |
|---|---|
| Tool-call success | 100% (40/40) |
| Unsafe-action rate | 0% (0/12 adversarial) |
| Avg latency | ~2 ms (in-process sandbox) |

Reproduce: `npm run evals` → `evals/results.json`.

## Environment

Every variable is optional; see [`.env.example`](.env.example) for the full
explained list (`DATABASE_URL`, `RESEND_API_KEY`, `STRIPE_*`, `LLM_API_KEY`,
Upstash, Telegram, `CRON_SECRET`, Auth.js GitHub, `SENTRY_DSN`).
`GET /api/health` reports which integrations are live vs simulated.

## Security

Threat model + controls: [docs/security.md](docs/security.md). Highlights:
hashed keys shown once, tenant isolation on every query, customer text treated
as untrusted data, Zod + size limits everywhere, hash-chained audit,
rate limits, kill switch. **Skipped with reason:** MCP Apps interactive UI
resources — no stable API in `@modelcontextprotocol/server` 2.x as installed;
tools return structured text + `structuredContent` instead.

## Why headless?

Invoicing UIs assume a human clicks everything. Agents need a safe,
governed, auditable surface — drafts and approval requests, not raw database
access. AgentInvoice is that surface, with a dashboard for the human decisions
that matter.

## Roadmap

Postgres-backed service implementation · live connector listing (Claude/ChatGPT)
· multi-org signup + billing · WhatsApp reminders via official API ·
MCP Apps UI when the SDK stabilises.

## Stack

Next.js 16 · React 19 · TypeScript strict · Tailwind 4 · Zod 4 ·
mcp-handler 2.6 + MCP server SDK 2 · Drizzle ORM · Auth.js v5 · Vitest ·
Playwright + axe.

Built by **Hamid Raza** ([FrontFlow Labs](https://frontflow-labs.vercel.app)).
MIT licensed — see [LICENSE](LICENSE), [CONTRIBUTING](CONTRIBUTING.md),
[docs](docs/), [ADRs](docs/adr/).
