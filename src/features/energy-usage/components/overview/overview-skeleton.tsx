import { Skeleton } from "@/components/ui/skeleton";

export function OverviewSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading usage data</span>
      <Skeleton className="mb-8 h-14 w-64" />
      <Skeleton className="mb-6 h-[5.5rem] w-full sm:h-9 sm:w-96" />
      <div className="mb-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
        <Skeleton className="col-span-2 h-20 sm:col-span-1" />
        <Skeleton className="col-span-2 h-20 sm:col-span-1" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
      <Skeleton className="mb-8 h-96" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
