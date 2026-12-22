import { NextResponse } from "next/server";
import { exchangeCode } from "@/lib/server/oauth";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const ct = req.headers.get("content-type") ?? "";
  const params: Record<string, string> = ct.includes("application/json")
    ? await req.json()
    : Object.fromEntries(new URLSearchParams(await req.text()));
  if (params.grant_type !== "authorization_code") {
    return NextResponse.json({ error: "unsupported_grant_type" }, { status: 400 });
  }
  const result = exchangeCode({
    code: params.code ?? "", clientId: params.client_id ?? "", redirectUri: params.redirect_uri ?? "",
    codeVerifier: params.code_verifier ?? "", resource: params.resource ?? null,
  });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({
    access_token: result.accessToken, token_type: "Bearer", expires_in: result.expiresIn,
    scope: result.scopes.join(" "),
  });
}
