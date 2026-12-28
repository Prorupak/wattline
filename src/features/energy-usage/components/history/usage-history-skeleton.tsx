import { Skeleton } from "@/components/ui/skeleton";

export function UsageHistorySkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading usage history</span>
      <Skeleton className="mb-8 h-14 w-64" />
      <Skeleton className="mb-6 h-[5.5rem] w-full sm:h-9 sm:w-96" />
      <div className="grid gap-3 rounded-panel border border-border bg-card p-4 sm:p-6">
        {Array.from({ length: 10 }, (_, row) => (
          <Skeleton key={row} className="h-8" />
        ))}
      </div>
    </div>
  );
}
