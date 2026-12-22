import { NextResponse } from "next/server";
import { z } from "zod";
import { issueCode, parseScopes, registerClient } from "@/lib/server/oauth";
import { getStore } from "@/lib/services/store";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
/** Consent decision from the UI. Approved → issue code + redirect URL (with iss). */
export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  const body = z.object({
    approved: z.boolean(), client_id: z.string().min(1), redirect_uri: z.string().url(),
    code_challenge: z.string().min(10), scope: z.string().optional(), state: z.string().optional(),
    resource: z.string().optional(), client_name: z.string().optional(),
  }).parse(await req.json());
  const redirect = new URL(body.redirect_uri);
  if (body.state) redirect.searchParams.set("state", body.state);
  redirect.searchParams.set("iss", origin);
  if (!body.approved) {
    redirect.searchParams.set("error", "access_denied");
    return NextResponse.json({ ok: true, redirectUrl: redirect.toString() });
  }
  // Demo: auto-register unknown clients (CIMD/DCR clients arrive pre-registered in production).
  if (!getStore().oauthClients.some(c => c.clientId === body.client_id)) {
    const c = registerClient({ client_name: body.client_name ?? "MCP Client", redirect_uris: [body.redirect_uri] });
    c.clientId = body.client_id;
  }
  const code = issueCode({
    clientId: body.client_id, redirectUri: body.redirect_uri, codeChallenge: body.code_challenge,
    scopes: parseScopes(body.scope ?? null), resource: body.resource ?? `${origin}/api/mcp`,
  });
  redirect.searchParams.set("code", code);
  return NextResponse.json({ ok: true, redirectUrl: redirect.toString() });
}
