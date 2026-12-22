# Contributing to AgentInvoice

Thanks for helping. AgentInvoice has one hard rule: **agents never get
unguarded write access.** Every new agent capability must go through
`runTool` governance (scopes, kill switch, budgets, policies, idempotency,
dry-run) and risky actions must route to human approval. There is no delete
tool, and there never will be one.

## Setup
```bash
npm install
npm run dev        # demo mode, zero env vars needed
npm test           # vitest
npm run evals      # 40 agent scenarios
npm run typecheck
```

## Ground rules
- Money is integer minor units everywhere. Dates are ISO strings.
- Tenant isolation: every query filters by `organizationId`; cross-tenant ids
  read as not-found. Add a tenant test for new queries.
- Customer text is untrusted data, never instructions.
- Simulated paths (email, payments, LLM mock) must be labelled simulated.
- No secrets in code, logs, or commits. Keys are shown once, stored hashed.
- New MCP tools need: Zod schema with size limits, LLM-grade description with
  safety note, annotations, a unit test, and an eval scenario.
- Keep the shared contract (`src/lib/contracts/`) stable; shape changes need
  a PROGRESS.md note.

## PRs
Small, focused, with test evidence. CI runs lint, typecheck, tests, evals,
build, dependency audit, and Playwright + axe.
