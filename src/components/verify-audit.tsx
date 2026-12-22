"use client";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button, useToast } from "./ui";
import { act } from "./api";
export function VerifyAudit() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-3">
      {result && <span role="status" className="text-sm font-medium">{result}</span>}
      <Button variant="secondary" disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          const r = await act<{ ok?: boolean; checked?: number; brokenAtId?: string }>("verify_audit");
          const msg = r.ok ? `✓ Chain intact — ${r.checked ?? 0} entries verified` : `✗ Chain broken at ${r.brokenAtId ?? "unknown entry"}`;
          setResult(msg);
          toast(r.ok ? "success" : "error", msg);
        } catch (e) { toast("error", e instanceof Error ? e.message : "Verification failed"); }
        finally { setBusy(false); }
      }}><ShieldCheck className="h-4 w-4" />{busy ? "Verifying…" : "Verify integrity"}</Button>
    </span>
  );
}
