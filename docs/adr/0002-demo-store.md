# ADR 0002 — Seeded in-memory demo store + Drizzle production path
Status: accepted. Date: 2026-12-22.
Context: zero-env demo must work on Vercel serverless; real persistence needs Postgres.
Decision: deterministic seeded in-memory store behind the service layer
(ephemeral per instance, labelled "Demo mode"); full Drizzle schema + SQL
migration + seed script for Neon/Supabase via DATABASE_URL.
Consequences: demo data does not persist — stated in UI/README/health.
Production swap = implement the same service interface over Drizzle queries;
contracts, tools, governance and tests are unchanged.
