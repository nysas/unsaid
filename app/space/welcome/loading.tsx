import { GlassPanel } from "@/components/glass-panel";
import { Skeleton, SkeletonText } from "@/components/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-8 sm:px-6 sm:py-12" aria-busy="true" aria-label="Loading">
      <GlassPanel padding="lg" aria-hidden className="flex flex-col gap-6">
        <Skeleton className="mx-auto h-12 w-64" />
        <SkeletonText lines={2} />
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24" rounded="glass" />
          ))}
        </div>
      </GlassPanel>
    </main>
  );
}
