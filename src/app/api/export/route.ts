import { HUMAN_CTX } from "@/lib/contracts/services";
import { services } from "@/lib/services";
import { bearerActor } from "@/lib/server/api-auth";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const ctx = bearerActor(req) ?? HUMAN_CTX;
  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "json";
  return new Response(services.exportOrgData(ctx, format), {
    headers: { "Content-Type": format === "csv" ? "text/csv" : "application/json", "Content-Disposition": `attachment; filename="agentinvoice-export.${format}"` },
  });
}
