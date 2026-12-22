import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { Logo } from "@/components/shell";
export const metadata = { title: "Simulated checkout", robots: { index: false } };
export default function SimulatedPayPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="mb-8 flex justify-center"><Logo /></div>
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--warn-bg)] text-[var(--warn)]"><FlaskConical className="h-8 w-8" /></span>
      <h1 className="mt-5 text-3xl font-bold">Simulated checkout</h1>
      <p className="mt-2 text-muted">This is a labelled simulation — no real charge was made. Configure <code>STRIPE_SECRET_KEY</code> for real Stripe test checkout.</p>
      <Link href="/dashboard" className="grad mt-7 inline-block rounded-2xl px-6 py-3 font-semibold text-white">Back to dashboard</Link>
    </main>
  );
}
