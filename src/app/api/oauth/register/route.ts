import { NextResponse } from "next/server";
import { registerClient } from "@/lib/server/oauth";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
/** Dynamic Client Registration (RFC 7591) — compatibility only; current MCP
 *  spec deprecates DCR in favour of Client ID Metadata Documents (CIMD). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const client = registerClient({ client_name: body.client_name, redirect_uris: body.redirect_uris });
  return NextResponse.json({
    client_id: client.clientId, client_name: client.clientName,
    redirect_uris: client.redirectUris, grant_types: ["authorization_code"],
    response_types: ["code"], token_endpoint_auth_method: "none",
  }, { status: 201 });
}
