import { NextResponse } from "next/server";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
/** OAuth authorize: validate basics, hand off to the consent screen (Module 1 UI). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams;
  if (q.get("response_type") !== "code") return NextResponse.json({ error: "unsupported_response_type" }, { status: 400 });
  if (!q.get("client_id") || !q.get("redirect_uri")) return NextResponse.json({ error: "invalid_request", error_description: "client_id and redirect_uri required" }, { status: 400 });
  if (q.get("code_challenge_method") !== "S256" || !q.get("code_challenge")) {
    return NextResponse.json({ error: "invalid_request", error_description: "PKCE S256 code_challenge required" }, { status: 400 });
  }
  const consent = new URL("/oauth/consent", url.origin);
  q.forEach((v, k) => consent.searchParams.set(k, v));
  return NextResponse.redirect(consent);
}
