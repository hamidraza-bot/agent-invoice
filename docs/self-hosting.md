# Self-hosting

## Demo (zero config)
```bash
npm install && npm run build && npm start
```
Seeded demo data, simulated email/payments, public demo API key. Data is
ephemeral — perfect for evaluation, not for real books.

## Production checklist
1. **Database**: create Neon/Supabase Postgres, set `DATABASE_URL`, apply
   `drizzle/0000_init.sql` (or `npm run db:migrate`), run `npm run db:seed`.
   Note: the service layer currently runs on the demo store; the Drizzle
   schema/migrations/seed are the production data path — see ADR 0002 for
   exactly what swaps.
2. **Auth**: set `AUTH_SECRET`, `AUTH_GITHUB_ID/SECRET` for dashboard login.
3. **Email**: `RESEND_API_KEY` + verified `EMAIL_FROM` domain.
4. **Payments**: Stripe test keys first (`STRIPE_SECRET_KEY`,
   `STRIPE_WEBHOOK_SECRET`), point the webhook at `/api/webhooks/stripe`.
5. **Rate limit**: Upstash Redis REST vars for multi-instance limits.
6. **Cron**: schedule `/api/cron/recurring` daily with `CRON_SECRET`
   (Vercel Cron config in `vercel.json` or your scheduler).
7. **Keys**: delete/rotate the seeded demo key; issue per-agent keys with
   least-privilege scopes and budgets.
8. **Notifications**: `NOTIFY_EMAIL` and/or Telegram bot vars for approvals.
