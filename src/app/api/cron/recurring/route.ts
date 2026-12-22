import { NextResponse } from "next/server";
import * as core from "@/lib/services/core";
import { HUMAN_CTX } from "@/lib/contracts/services";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
/** Vercel Cron: generate due recurring invoices + apply late fees. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const recurring = core.generateRecurring();
  const lateFees = core.applyLateFees(HUMAN_CTX);
  return NextResponse.json({ ok: true, data: { recurring, lateFees } });
}
