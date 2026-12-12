import { Clock, MessageCircleHeart, Sparkles } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { QualifiedBadge } from "@/components/badge";
import { Chip, Tag } from "@/components/chip";
import { StarRating } from "@/components/star-rating";
import { domains, feedbackTags, preferences } from "@/lib/content";

/** Decorative mock of a question and its replies for the landing hero. */
export function HeroPreview() {
  return (
    <div aria-label="Example of an anonymous question and a reply" role="img" className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div aria-hidden className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(var(--accent-rgb)/0.22),transparent)] blur-2xl" />

      <article aria-hidden className="glass animate-float rounded-glass p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Tag size="sm">{domains.education}</Tag>
          <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
            <Clock className="size-3.5" /> Asked anonymously · 2h ago
          </span>
        </div>
        <p className="mt-4 text-[1.0625rem] leading-relaxed text-ink">
          I got into the course everyone wanted for me, and I already know it isn’t what I want. How do I even start that conversation at home?
        </p>
        <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
          <Sparkles className="size-3.5 text-accent" />
          Hoping to hear from: <span className="font-semibold text-ink">{preferences.lived}</span>
        </div>
      </article>

      <article
        aria-hidden
        className="glass relative z-10 -mt-3 ml-6 rounded-glass p-5 [animation-delay:-2.5s] animate-float sm:ml-14 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <Avatar username="lantern_owl" size="md" decorative />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
              lantern_owl <QualifiedBadge />
            </p>
            <p className="text-xs text-ink-subtle">Been there · 41 minutes ago</p>
          </div>
        </div>
        <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink-muted">
          I switched streams in my second year. What helped most was walking in with a plan — what I’d do instead, and how I’d pay for it — not just a feeling…
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Chip size="sm" selected>
            {feedbackTags[0]}
          </Chip>
          <StarRating value={5} size="sm" />
        </div>
      </article>

      <div
        aria-hidden
        className="glass-strong absolute -bottom-5 left-0 z-20 flex items-center gap-2.5 rounded-full py-2 pl-2 pr-4 [animation-delay:-4s] animate-float sm:-left-6"
      >
        <span className="flex -space-x-2">
          {["fern_static", "lantern_owl", "night_tide"].map((name) => (
            <Avatar key={name} username={name} size="xs" decorative className="ring-2 ring-black/60" />
          ))}
        </span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <MessageCircleHeart className="size-4 text-accent" /> 3 perspectives
        </span>
      </div>
    </div>
  );
}
