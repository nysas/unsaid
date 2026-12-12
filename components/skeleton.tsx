import { cn } from "@/components/cn";

/** Shimmering placeholder block. Size it with className (e.g. "h-4 w-32"). */
export function Skeleton({ className, rounded = "md" }: { className?: string; rounded?: "md" | "full" | "glass" }) {
  return (
    <div
      aria-hidden
      className={cn("skeleton-shimmer", rounded === "full" ? "rounded-full" : rounded === "glass" ? "rounded-glass" : "rounded-lg", className)}
    />
  );
}

/** Paragraph-shaped skeleton with a shorter last line. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("flex flex-col gap-2.5", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-3/5" : "w-full")} />
      ))}
    </div>
  );
}

/** Card-shaped skeleton matching <Card> with an avatar header. Wrap lists in an element with aria-busy. */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("glass flex flex-col gap-4 rounded-glass p-5 sm:p-6", className)}>
      <div className="flex items-center gap-3">
        <Skeleton rounded="full" className="size-10" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <SkeletonText />
    </div>
  );
}
