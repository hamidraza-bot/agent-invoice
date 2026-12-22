"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, CreditCard } from "lucide-react";
import { Button, Confetti, useToast } from "./ui";
import { act } from "./api";

export function PublicPay({ token, amountLabel, stripeConfigured }: { token: string; amountLabel: string; stripeConfigured: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState(false);
  if (paid) return <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--good-bg)] px-5 py-4 font-semibold text-[var(--good)]"><BadgeCheck className="h-5 w-5" />Paid — thank you! 🎉</p>;
  return (
    <div className="text-center">
      <Confetti show={paid} />
      <Button size="lg" className="w-full sm:w-auto" disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          const r = await act<{ checkoutUrl?: string; url?: string; simulated?: boolean }>("public_pay", { token });
          const url = r.checkoutUrl ?? r.url;
          if (url && !r.simulated) { window.location.href = url; return; }
          setPaid(true);
          toast("success", r.simulated ? "Simulated payment recorded (demo — no real charge)" : "Payment recorded");
          router.refresh();
        } catch (e) { toast("error", e instanceof Error ? e.message : "Payment failed"); }
        finally { setBusy(false); }
      }}>
        <CreditCard className="h-5 w-5" />{busy ? "Processing…" : `Pay ${amountLabel}`}
      </Button>
      <p className="mt-2.5 text-[13px] text-muted">
        {stripeConfigured ? "Secure checkout via Stripe." : "Simulated payment — demo mode, no real charge is made."}
      </p>
    </div>
  );
}
