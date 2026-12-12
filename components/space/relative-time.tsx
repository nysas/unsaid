import { fullDate, timeAgo } from "@/lib/format";

/** Relative timestamp with the full date on hover. Safe in server and client components. */
export function RelativeTime({ iso, className }: { iso: string; className?: string }) {
  return (
    <time dateTime={iso} title={fullDate(iso)} suppressHydrationWarning className={className}>
      {timeAgo(iso)}
    </time>
  );
}
