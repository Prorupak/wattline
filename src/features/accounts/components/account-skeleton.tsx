import { Skeleton } from "@/components/ui/skeleton";

export function AccountSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading account information</span>
      <Skeleton className="mb-8 h-14 w-64" />
      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, panel) => (
          <Skeleton key={panel} className="h-48" />
        ))}
      </div>
    </div>
  );
}
