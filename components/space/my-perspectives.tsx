"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/badge";
import { GlassPanel } from "@/components/glass-panel";
import { DomainTag } from "@/components/space/domain-meta";
import { DeleteButton } from "@/components/space/delete-button";
import { RelativeTime } from "@/components/space/relative-time";
import { useRun } from "@/components/space/use-run";
import { useToast } from "@/components/toast";
import { Toggle } from "@/components/toggle";
import { deletePerspective, setPerspectivePublic } from "@/lib/actions/perspectives";
import type { Domain } from "@/lib/content";
import { plural } from "@/lib/format";

export type OwnPerspective = {
  id: string;
  question_id: string;
  body: string;
  is_public: boolean;
  status: "open" | "hidden" | "removed";
  helpful_count: number;
  created_at: string;
  domain: Domain | null;
};

/** The person's own replies, each with a public-profile switch and a delete. */
export function MyPerspectives({ items }: { items: OwnPerspective[] }) {
  return (
    <ul className="flex flex-col gap-3" aria-label="Your perspectives">
      {items.map((item) => (
        <li key={item.id}>
          <PerspectiveRow item={item} />
        </li>
      ))}
    </ul>
  );
}

function PerspectiveRow({ item }: { item: OwnPerspective }) {
  const { run, pending } = useRun();
  const { toast } = useToast();
  // Optimistic: flip right away, put it back (with a toast) if the server says no.
  const [isPublic, setIsPublic] = useState(item.is_public);
  const [synced, setSynced] = useState(item.is_public);
  if (synced !== item.is_public) {
    setSynced(item.is_public);
    setIsPublic(item.is_public);
  }
  return (
    <GlassPanel as="article" variant="subtle" padding="sm" className="flex flex-col gap-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        {item.domain && <DomainTag domain={item.domain} />}
        {item.status === "hidden" && <Badge tone="warning">In review</Badge>}
        {item.status === "removed" && <Badge tone="danger">Removed</Badge>}
        <RelativeTime iso={item.created_at} className="ml-auto text-xs text-ink-subtle" />
      </div>
      <Link href={`/space/questions/${item.question_id}`} className="rounded-md text-[0.9375rem] leading-relaxed text-ink hover:underline">
        <span className="line-clamp-3 whitespace-pre-line">{item.body}</span>
      </Link>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/8 pt-3">
        <span className="text-sm text-ink-muted">{item.helpful_count === 0 ? "No helpful marks yet" : `${plural(item.helpful_count, "helpful mark")}`}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Toggle
            label={
              <span className="inline-flex items-center gap-1.5 text-[0.8125rem]">
                {isPublic ? <Eye aria-hidden className="size-4 text-accent" /> : <EyeOff aria-hidden className="size-4" />}
                {isPublic ? "On my public profile" : "Not on my public profile"}
              </span>
            }
            checked={isPublic}
            disabled={pending}
            onCheckedChange={(next) => {
              setIsPublic(next);
              run(() => setPerspectivePublic(item.id, next), {
                onError: (message) => {
                  setIsPublic(!next);
                  toast({ title: "That didn’t go through", description: message, tone: "error" });
                },
              });
            }}
          />
          <DeleteButton
            label="Delete"
            title="Delete this perspective?"
            description="It will be removed everywhere, along with any feedback on it. This can’t be undone."
            confirmLabel="Delete perspective"
            action={() => deletePerspective(item.id)}
          />
        </div>
      </div>
    </GlassPanel>
  );
}
