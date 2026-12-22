import { Skeleton } from "@/components/ui";
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="space-y-5">
      <Skeleton className="h-9 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
      <div className="grid gap-4 lg:grid-cols-3"><Skeleton className="h-72 rounded-2xl lg:col-span-2" /><Skeleton className="h-72 rounded-2xl" /></div>
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  );
}
