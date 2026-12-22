import { randomBytes, createHash } from "node:crypto";
import { getStore, sha256, uid, iso } from "@/lib/services/store";
import { DEMO_ORG_ID, SCOPES, type Scope } from "@/lib/contracts";
/**
 * OAuth 2.1 authorization server (demo store): auth-code + PKCE S256,
 * RFC 8707 resource binding, RFC 9728/8414 metadata, DCR for compat
 * (deprecated by current MCP spec in favour of CIMD — see docs/security.md).
 * Codes/tokens are stored SHA-256 hashed only.
 */
export const parseScopes = (s: string | null): Scope[] => {
  const wanted = (s ?? "").split(/\s+/).filter(Boolean);
  const valid = wanted.filter((x): x is Scope => (SCOPES as readonly string[]).includes(x));
  return valid.length ? valid : ["invoices:read", "customers:read"];
};
export function registerClient(input: { client_name?: string; redirect_uris?: string[] }) {
  const client = {
    clientId: uid("client"), clientName: input.client_name?.slice(0, 100) || "MCP Client",
    redirectUris: (input.redirect_uris ?? []).slice(0, 10), createdAt: iso(Date.now()),
  };
  getStore().oauthClients.push(client);
  return client;
}
export function issueCode(input: { clientId: string; redirectUri: string; codeChallenge: string; scopes: Scope[]; resource: string | null }): string {
  const raw = randomBytes(32).toString("base64url");
  getStore().oauthCodes.push({
    codeHash: sha256(raw), clientId: input.clientId, organizationId: DEMO_ORG_ID,
    redirectUri: input.redirectUri, codeChallenge: input.codeChallenge, scopes: input.scopes,
    resource: input.resource, expiresAt: Date.now() + 10 * 60_000, used: false,
  });
  return raw;
}
export function exchangeCode(input: { code: string; clientId: string; redirectUri: string; codeVerifier: string; resource: string | null }):
  { accessToken: string; scopes: Scope[]; expiresIn: number } | { error: string } {
  const store = getStore();
  const rec = store.oauthCodes.find(c => c.codeHash === sha256(input.code));
  if (!rec || rec.used) return { error: "invalid_grant: code unknown or already used" };
  if (rec.expiresAt < Date.now()) return { error: "invalid_grant: code expired" };
  if (rec.clientId !== input.clientId) return { error: "invalid_grant: client mismatch" };
  if (rec.redirectUri !== input.redirectUri) return { error: "invalid_grant: redirect_uri mismatch" };
  const challenge = createHash("sha256").update(input.codeVerifier).digest("base64url");
  if (challenge !== rec.codeChallenge) return { error: "invalid_grant: PKCE verification failed" };
  if (rec.resource && input.resource && rec.resource !== input.resource) return { error: "invalid_target: resource mismatch (RFC 8707)" };
  rec.used = true;
  const accessToken = `ai_oauth_${randomBytes(32).toString("base64url")}`;
  const expiresIn = 3600;
  store.oauthTokens.push({
    tokenHash: sha256(accessToken), clientId: rec.clientId, organizationId: rec.organizationId,
    scopes: rec.scopes, resource: rec.resource, expiresAt: Date.now() + expiresIn * 1000, createdAt: iso(Date.now()),
  });
  return { accessToken, scopes: rec.scopes, expiresIn };
}
