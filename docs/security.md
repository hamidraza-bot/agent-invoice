# Security & threat model

## Assets
Invoices/customers (tenant data), API keys, OAuth tokens, audit integrity,
the owner's approval authority.

## Trust boundaries
1. **Agents are semi-trusted.** They authenticate (hashed API key or OAuth
   token) but every call passes governance; risky actions need a human.
2. **Customer/record text is untrusted data.** Names, notes and invoice text
   may contain prompt injection; tool descriptions instruct models to treat
   them as data, and the server never executes record content.
3. **Tenants are isolated.** Every query filters by `organizationId`;
   cross-tenant ids read as not-found (tested).

## Controls
- API keys: shown once, SHA-256 hashed at rest, prefix-only listing, scopes,
  pause/revoke/expiry, daily budget, last-used tracking.
- OAuth 2.1: auth-code + PKCE S256 only, RFC 8707 resource binding,
  RFC 9728/8414 metadata, `iss` on redirect, hashed codes/tokens, 10-min
  code expiry, single-use codes. DCR endpoint shipped for compatibility;
  current MCP spec deprecates DCR in favour of Client ID Metadata Documents
  (CIMD) — metadata advertises CIMD support.
- No delete tool; send/void always human-approved; payment auto-approve
  threshold; approval expiry (3 days), approve-with-edits, rejection reasons.
- Hash-chained audit log (SHA-256 prev-hash chain) with verify endpoint.
- Zod validation + payload size limits on every tool/action; SQL-ish and
  unicode/RTL inputs treated as plain strings; NL search compiles to a
  parameterised filter, never raw SQL.
- Rate limiting per key (Upstash REST when configured, in-memory fallback
  labelled), max-actions/hour policy, kill switch.
- Security headers (CSP, HSTS, nosniff, referrer, permissions) in
  `next.config.ts`. Structured logs redact secret-looking fields; secrets
  never logged.
- Stripe webhook: HMAC signature verification + idempotent by event id.
  Outgoing webhooks HMAC-signed.
- Sentry: env-gated no-op wrapper (`SENTRY_DSN`); no SDK bundled to keep the
  demo zero-dependency — wire `@sentry/nextjs` in `captureError` if desired.

## Known demo-mode limitations (honest)
- In-memory store is ephemeral per serverless instance; demo API key is
  public by design (seeded, labelled). Rotate/disable in production.
- Email/Stripe/LLM are simulated unless env keys are set; simulated paths
  are labelled in API responses and UI.
- OAuth consent auto-registers unknown clients in demo mode; production
  should require pre-registered/CIMD clients and real user auth (Auth.js).
