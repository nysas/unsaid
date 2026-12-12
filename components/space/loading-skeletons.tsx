import { GlassPanel } from "@/components/glass-panel";
import { Skeleton, SkeletonCard, SkeletonText } from "@/components/skeleton";

/** Title + subtitle placeholder matching <PageHeader>. */
export function HeaderSkeleton({ actions }: { actions?: boolean }) {
  return (
    <div aria-hidden className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-64 max-w-full sm:h-12 sm:w-96" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      {actions && <Skeleton rounded="full" className="h-11 w-36" />}
    </div>
  );
}

export function FeedSkeleton({ count = 4, chips = true }: { count?: number; chips?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <HeaderSkeleton actions />
      {chips && (
        <div aria-hidden className="mb-6 flex flex-wrap gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} rounded="full" className="h-9 w-24" />
          ))}
        </div>
      )}
      <div className="flex flex-col gap-4">
        {Array.from({ length: count }, (_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
      <span className="sr-only" role="status">
        Loading…
      </span>
    </div>
  );
}

export function PanelSkeleton({ sections = 3 }: { sections?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <HeaderSkeleton />
      <div className="flex flex-col gap-6">
        {Array.from({ length: sections }, (_, i) => (
          <GlassPanel key={i} aria-hidden className="flex flex-col gap-4">
            <Skeleton className="h-5 w-40" />
            <SkeletonText lines={3} />
          </GlassPanel>
        ))}
      </div>
      <span className="sr-only" role="status">
        Loading…
      </span>
    </div>
  );
}
