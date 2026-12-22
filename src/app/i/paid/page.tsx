import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Logo } from "@/components/shell";
export const metadata = { title: "Payment received", robots: { index: false } };
export default function PaidPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="mb-8 flex justify-center"><Logo /></div>
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--good-bg)] text-[var(--good)]"><BadgeCheck className="h-8 w-8" /></span>
      <h1 className="mt-5 text-3xl font-bold">Payment received 🎉</h1>
      <p className="mt-2 text-muted">Thank you — the sender will see this invoice marked paid once the payment confirms.</p>
      <Link href="/" className="grad mt-7 inline-block rounded-2xl px-6 py-3 font-semibold text-white">About AgentInvoice</Link>
    </main>
  );
}
