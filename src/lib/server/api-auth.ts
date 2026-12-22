import * as core from "@/lib/services/core";
import type { ActorContext } from "@/lib/contracts";
/** Bearer auth for REST API: API key or OAuth access token. */
export function bearerActor(req: Request): ActorContext | null {
  const m = (req.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  return core.resolveApiKey(m[1].trim())?.ctx ?? core.resolveOAuthToken(m[1].trim());
}
export const unauthorized = (origin: string) => new Response(
  JSON.stringify({ ok: false, message: "Unauthorized — provide a Bearer API key." }),
  { status: 401, headers: { "Content-Type": "application/json", "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"` } },
);
