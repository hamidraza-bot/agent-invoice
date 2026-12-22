import Link from "next/link";
import { Bot, Search, ScrollText, User } from "lucide-react";
import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { fmtDateTime, safe } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHead } from "@/components/ui";
import { VerifyAudit } from "@/components/verify-audit";

export const metadata = { title: "Audit log" };
export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const actorType = sp.actor === "human" || sp.actor === "agent" ? sp.actor : "all";
  const { entries, total } = safe(
    () => services.listAudit(HUMAN_CTX, { actorType, search: sp.search, pageSize: 100 }),
    { entries: [], total: 0 },
  );
  const tab = (label: string, value: string) => (
    <Link key={value} href={`/dashboard/audit?actor=${value}${sp.search ? `&search=${encodeURIComponent(sp.search)}` : ""}`}
      aria-current={actorType === value ? "page" : undefined}
      className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium ${actorType === value ? "grad text-white" : "border border-line bg-surface text-muted hover:text-ink"}`}>{label}</Link>
  );
  return (
    <>
      <PageHead title="Audit log" sub={`${total} hash-chained entries · every human and agent action, tamper-evident`} action={<VerifyAudit />} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tab("Everyone", "all")}{tab("Dashboard (human)", "human")}{tab("AI agents", "agent")}
        <form role="search" action="/dashboard/audit" className="ms-auto">
          <input type="hidden" name="actor" value={actorType} />
          <label className="relative block">
            <span className="sr-only">Search audit log</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input name="search" defaultValue={sp.search ?? ""} placeholder="Search action, actor, entity…"
              className="w-64 rounded-xl border border-line bg-surface py-2 pe-3 ps-9 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" />
          </label>
        </form>
      </div>
      <Card>
        {entries.length === 0
          ? <EmptyState icon={<ScrollText className="h-6 w-6" />} title="No audit entries match" body="Actions by you and your agents will appear here with a tamper-evident hash chain." />
          : <ol className="relative space-y-0 border-s border-line ps-6" aria-label="Audit timeline">
            {entries.map((e) => (
              <li key={e.id} className="relative pb-5 last:pb-1">
                <span className={`absolute -start-[37px] top-0 flex h-6 w-6 items-center justify-center rounded-full text-white ${e.actorType === "agent" ? "grad" : "bg-[var(--muted)]"}`} aria-hidden>
                  {e.actorType === "agent" ? <Bot className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                </span>
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{e.actorName}</span>
                  <Badge tone={e.actorType}>{e.actorType === "agent" ? `AI agent · ${e.actorName}` : "Dashboard"}</Badge>
                  <span className="text-muted">{e.action.replaceAll("_", " ")} · {e.entity} <span className="tnum">{e.entityId.slice(0, 12)}</span></span>
                </p>
                <p className="mt-0.5 text-[13px] text-muted">{fmtDateTime(e.createdAt)} · <span className="tnum" title={`hash ${e.hash}`}>#{e.hash.slice(0, 10)}</span>
                  {Object.keys(e.metadata ?? {}).length > 0 && <> · {Object.entries(e.metadata).slice(0, 3).map(([k, v]) => `${k}: ${String(v).slice(0, 40)}`).join(" · ")}</>}
                </p>
              </li>
            ))}
          </ol>}
      </Card>
    </>
  );
}
