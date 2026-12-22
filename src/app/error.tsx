"use client";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bad-bg)] text-[var(--bad)]"><AlertTriangle className="h-7 w-7" /></span>
      <h1 className="mt-5 text-3xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted">Your data is safe — this is a display error. {error.digest ? `Reference: ${error.digest}` : ""}</p>
      <div className="mt-7 flex justify-center gap-3">
        <button onClick={reset} className="grad rounded-2xl px-5 py-3 font-semibold text-white">Try again</button>
        <Link href="/dashboard" className="rounded-2xl border border-line px-5 py-3 font-semibold">Dashboard</Link>
      </div>
    </main>
  );
}
