import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { MarketingShell } from "@/components/marketing";
export default function NotFound() {
  return (
    <MarketingShell>
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <span className="grad mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white"><FileQuestion className="h-7 w-7" /></span>
        <h1 className="mt-5 text-3xl font-bold">Page not found</h1>
        <p className="mt-2 text-muted">That invoice, page or link doesn&rsquo;t exist (demo data resets, so old links expire). صفحہ نہیں ملا۔</p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href="/dashboard" className="grad rounded-2xl px-5 py-3 font-semibold text-white">Open demo dashboard</Link>
          <Link href="/" className="rounded-2xl border border-line px-5 py-3 font-semibold">Home</Link>
        </div>
      </div>
    </MarketingShell>
  );
}
