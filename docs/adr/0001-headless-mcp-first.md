# ADR 0001 — Headless, MCP-first architecture
Status: accepted. Date: 2026-12-22.
Context: invoicing tools are GUI-first; AI agents need a safe programmatic surface.
Decision: one service layer, three surfaces — dashboard (human), MCP tools
(agent), REST (fallback). Governance lives in the tool executor so no surface
can bypass it.
Consequences: agents get drafts + approval requests, never direct send/void/delete.
