# ADR 0004 — OAuth 2.1 + API-key fallback
Status: accepted. Date: 2026-12-22.
Decision: MCP server is an OAuth 2.1 resource server (RFC 9728 metadata,
WWW-Authenticate challenge, PKCE S256, RFC 8707 resource, iss parameter).
DCR endpoint for compatibility; spec direction is CIMD. Hashed API keys remain
as the simple fallback for Claude Code / scripts.
Consequences: connector sign-in works with spec-compliant clients; not
claimed tested until exercised live against a real connector.
