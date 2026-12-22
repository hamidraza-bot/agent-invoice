"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, HandCoins, Send } from "lucide-react";
import { formatMoney, type Currency } from "@/lib/contracts";
import { Badge, Button, Card, EmptyState, useToast } from "./ui";
import { act } from "./api";
import { cn, fmtDate } from "@/lib/utils";

export interface CollectionRow {
  invoiceId: string; number: string; customerName: string; currency: Currency; totalMinor: number;
  amountPaidMinor: number; dueDate: string; daysOverdue: number; tone: "friendly" | "firm" | "final";
  drafts: Record<"en" | "ur" | "roman_ur", string>;
}
const LANGS = [["en", "English"], ["ur", "اردو"], ["roman_ur", "Roman Urdu"]] as const;
const TONE_TONE: Record<string, string> = { friendly: "approved", firm: "pending", final: "rejected" };
export function CollectionsClient({ rows }: { rows: CollectionRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [lang, setLang] = useState<Record<string, "en" | "ur" | "roman_ur">>({});
  const [busy, setBusy] = useState("");
  const [requested, setRequested] = useState<Set<string>>(new Set());
  if (!rows.length) return <Card><EmptyState icon={<HandCoins className="h-6 w-6" />} title="Nothing overdue 🎉" body="When invoices pass their due date, polite-to-firm reminder drafts in English, Urdu and Roman Urdu will appear here." /></Card>;
  return (
    <div className="space-y-4">
      {rows.map((r) => {
        const l = lang[r.invoiceId] ?? "en";
        const days = r.daysOverdue;
        return (
          <Card key={r.invoiceId} className="fade-up">
            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/dashboard/invoices/${r.invoiceId}`} className="font-semibold hover:text-accent">{r.number}</Link>
              <span className="text-muted">{r.customerName}</span>
              <Badge tone={TONE_TONE[r.tone]}>{r.tone} tone</Badge>
              <span className="text-[13px] text-[var(--bad)]">{days} day{days === 1 ? "" : "s"} overdue · due {fmtDate(r.dueDate)}</span>
              <span className="tnum ms-auto font-bold">{formatMoney(Math.max(0, r.totalMinor - r.amountPaidMinor), r.currency)}</span>
            </div>
            <div className="mt-4 flex gap-1.5" role="tablist" aria-label={`Reminder language for ${r.number}`}>
              {LANGS.map(([code, label]) => (
                <button key={code} role="tab" aria-selected={l === code} onClick={() => setLang({ ...lang, [r.invoiceId]: code })}
                  className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-medium", l === code ? "grad text-white" : "border border-line text-muted hover:text-ink")}>{label}</button>
              ))}
            </div>
            <p dir={l === "ur" ? "rtl" : "ltr"} lang={l === "ur" ? "ur" : "en"}
              className={cn("mt-3 whitespace-pre-wrap rounded-2xl bg-surface2/70 p-4 text-sm leading-relaxed", l === "ur" && "text-right [font-family:var(--font-urdu),serif] leading-loose")}>
              {r.drafts[l]}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button disabled={busy === r.invoiceId || requested.has(r.invoiceId)} onClick={async () => {
                setBusy(r.invoiceId);
                try {
                  await act("request_reminder", { invoiceId: r.invoiceId, language: l, draft: r.drafts[l], tone: r.tone });
                  setRequested((s) => new Set(s).add(r.invoiceId));
                  toast("success", "Reminder requested — approve it in Approvals before anything is sent");
                  router.refresh();
                } catch (e) { toast("error", e instanceof Error ? e.message : "Could not request reminder"); }
                finally { setBusy(""); }
              }}>
                {requested.has(r.invoiceId) ? <><Check className="h-4 w-4" />Requested — see Approvals</> : <><Send className="h-4 w-4" />Request send (via approval)</>}
              </Button>
              <Button variant="secondary" onClick={async () => { await navigator.clipboard.writeText(r.drafts[l]).catch(() => {}); toast("success", "Draft copied"); }}>
                <Copy className="h-4 w-4" />Copy draft</Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
