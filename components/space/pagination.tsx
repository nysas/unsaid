import { ChevronLeft, ChevronRight } from "lucide-react";
import { ButtonLink } from "@/components/button";

/** Previous / next links that keep the current filters. `hasMore` comes from fetching one row past the page. */
export function Pagination({ basePath, params, page, hasMore }: { basePath: string; params?: Record<string, string | undefined>; page: number; hasMore: boolean }) {
  if (page <= 1 && !hasMore) return null;
  const href = (target: number) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params ?? {})) if (value) search.set(key, value);
    if (target > 1) search.set("page", String(target));
    const query = search.toString();
    return query ? `${basePath}?${query}` : basePath;
  };
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-3">
      {page > 1 ? (
        <ButtonLink href={href(page - 1)} variant="secondary" size="sm" leadingIcon={<ChevronLeft aria-hidden />} scroll>
          Newer
        </ButtonLink>
      ) : (
        <span />
      )}
      <span className="text-sm text-ink-subtle">Page {page}</span>
      {hasMore ? (
        <ButtonLink href={href(page + 1)} variant="secondary" size="sm" trailingIcon={<ChevronRight aria-hidden />} scroll>
          Older
        </ButtonLink>
      ) : (
        <span />
      )}
    </nav>
  );
}
