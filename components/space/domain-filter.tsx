import { Check } from "lucide-react";
import Link from "next/link";
import { cn } from "@/components/cn";
import { domainIcons, domainList } from "@/components/space/domain-meta";
import { domains, type Domain } from "@/lib/content";

/** Topic filter as plain links, so it works without JavaScript and every state is a shareable URL. */
export function DomainFilter({ basePath, active, available = domainList }: { basePath: string; active?: Domain; available?: readonly Domain[] }) {
  const href = (domain?: Domain) => (domain ? `${basePath}?domain=${domain}` : basePath);
  const item = (selected: boolean) =>
    cn(
      "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition active:scale-[0.97] [&_svg]:size-4",
      selected ? "pebble-accent" : "glass-pebble text-ink hover:bg-white/12",
    );
  return (
    <nav aria-label="Filter by topic">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href={href()} aria-current={!active ? "true" : undefined} className={item(!active)}>
            {!active && <Check aria-hidden />}
            All topics
          </Link>
        </li>
        {available.map((domain) => {
          const Icon = domainIcons[domain];
          const selected = active === domain;
          return (
            <li key={domain}>
              <Link href={href(domain)} aria-current={selected ? "true" : undefined} className={item(selected)}>
                {selected ? <Check aria-hidden /> : <Icon aria-hidden />}
                {domains[domain]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
