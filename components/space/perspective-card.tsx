"use client";

import { Check, Heart, ThumbsDown, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Badge, QualifiedBadge } from "@/components/badge";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { Dialog } from "@/components/dialog";
import { GlassPanel } from "@/components/glass-panel";
import { PrivacyWarning } from "@/components/safety";
import { SegmentedControl } from "@/components/select";
import { RelativeTime } from "@/components/space/relative-time";
import { ReportButton } from "@/components/space/report-dialog";
import { DeleteButton } from "@/components/space/delete-button";
import { useRun } from "@/components/space/use-run";
import { StarRating } from "@/components/star-rating";
import { Textarea } from "@/components/textarea";
import { deletePerspective } from "@/lib/actions/perspectives";
import { submitFeedback } from "@/lib/actions/feedback";
import { feedbackTags } from "@/lib/content";
import type { Tables } from "@/lib/database.types";
import { plural } from "@/lib/format";

export type PerspectiveRow = Tables<"question_perspectives">;

export function PerspectiveCard({ perspective: p }: { perspective: PerspectiveRow }) {
  const hasRepute = p.replier_avg_rating !== null || p.replier_helpfulness_pct !== null;
  return (
    <GlassPanel as="article" aria-label={`Perspective from ${p.username}`} className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-3">
        <Avatar username={p.username} seed={p.avatar_seed} size="md" decorative />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/u/${p.username}`} className="truncate font-semibold text-ink hover:underline">
              {p.username}
            </Link>
            {p.is_qualified && <QualifiedBadge />}
            {p.is_mine && <Badge tone="accent">You</Badge>}
            {!p.is_qualified && !hasRepute && !p.is_mine && <Badge title="This person hasn’t received feedback yet">New replier</Badge>}
          </div>
          {hasRepute && (
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
              {p.replier_avg_rating !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <StarRating value={p.replier_avg_rating} size="sm" />
                  <span className="tabular-nums">
                    {p.replier_avg_rating.toFixed(1)} · {plural(p.replier_rating_count, "rating")}
                  </span>
                </span>
              )}
              {p.replier_helpfulness_pct !== null && <span className="tabular-nums">{Math.round(p.replier_helpfulness_pct)}% found them helpful</span>}
            </p>
          )}
        </div>
        <RelativeTime iso={p.created_at} className="text-xs text-ink-subtle" />
      </header>

      <p className="whitespace-pre-line text-[1rem] leading-relaxed text-ink">{p.body}</p>

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/8 pt-3">
        <span className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
          <Heart aria-hidden className="size-4" />
          {p.helpful_count === 0 ? "Not marked helpful yet" : `${plural(p.helpful_count, "person", "people")} found this helpful`}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {p.is_mine ? (
            <>
              <Link href="/space/profile#perspectives" className="rounded-full px-3 text-sm font-semibold text-ink-muted transition hover:text-ink">
                Manage on profile
              </Link>
              <DeleteButton
                label="Delete"
                title="Delete your perspective?"
                description="It will be removed from this question and your profile, along with any feedback on it. This can’t be undone."
                confirmLabel="Delete perspective"
                action={() => deletePerspective(p.id)}
              />
            </>
          ) : (
            <>
              <HelpfulControls perspective={p} />
              <ReportButton kind="perspective" id={p.id} />
            </>
          )}
        </div>
      </footer>
    </GlassPanel>
  );
}

/** One helpful / not-helpful mark per person. The asker gets a richer form; everyone else gets two quick buttons. */
function HelpfulControls({ perspective: p }: { perspective: PerspectiveRow }) {
  const { run, pending } = useRun();
  const [open, setOpen] = useState<boolean | null>(null);

  if (p.my_helpful !== null) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 text-sm font-medium text-ink-muted">
        <Check aria-hidden className="size-4 text-mint" />
        {p.my_helpful ? "You marked this helpful" : "You said this wasn’t helpful"}
      </span>
    );
  }

  if (p.on_my_question) {
    return (
      <>
        <Button variant="secondary" size="sm" leadingIcon={<ThumbsUp aria-hidden />} onClick={() => setOpen(true)}>
          This helped
        </Button>
        <Button variant="ghost" size="sm" leadingIcon={<ThumbsDown aria-hidden />} onClick={() => setOpen(false)}>
          Not really
        </Button>
        <FeedbackDialog perspective={p} initialHelpful={open ?? true} open={open !== null} onClose={() => setOpen(null)} />
      </>
    );
  }

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        loading={pending}
        leadingIcon={<ThumbsUp aria-hidden />}
        onClick={() => run(() => submitFeedback({ perspectiveId: p.id, helpful: true }))}
      >
        Helpful
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        leadingIcon={<ThumbsDown aria-hidden />}
        onClick={() => run(() => submitFeedback({ perspectiveId: p.id, helpful: false }))}
      >
        Not helpful
      </Button>
    </>
  );
}

function FeedbackDialog({ perspective: p, initialHelpful, open, onClose }: { perspective: PerspectiveRow; initialHelpful: boolean; open: boolean; onClose: () => void }) {
  // Remount the form each time the dialog opens so it starts from the button that was pressed.
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`How was ${p.username}’s perspective?`}
      description="You can only respond once, so take your time. The replier sees your feedback without your name."
      size="md"
    >
      {open && <FeedbackForm key={String(initialHelpful)} perspective={p} initialHelpful={initialHelpful} onClose={onClose} />}
    </Dialog>
  );
}

function FeedbackForm({ perspective: p, initialHelpful, onClose }: { perspective: PerspectiveRow; initialHelpful: boolean; onClose: () => void }) {
  const [helpful, setHelpful] = useState(initialHelpful);
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [thankYou, setThankYou] = useState("");
  const [error, setError] = useState<string>();
  const { run, pending } = useRun();

  return (
    <form
      className="flex flex-col gap-5 pb-2"
      onSubmit={(event) => {
        event.preventDefault();
        setError(undefined);
        run(() => submitFeedback({ perspectiveId: p.id, helpful, rating: rating || null, tags, thankYou }), {
          onSuccess: onClose,
          onError: setError,
        });
      }}
    >
      <SegmentedControl
        aria-label="Did this help?"
        value={helpful ? "yes" : "no"}
        onChange={(value) => setHelpful(value === "yes")}
        options={[
          { value: "yes", label: "It helped", icon: <ThumbsUp aria-hidden /> },
          { value: "no", label: "Not really", icon: <ThumbsDown aria-hidden /> },
        ]}
        fullWidth
      />

      <div className="flex flex-col gap-1.5">
        <span id={`rating-${p.id}`} className="text-sm font-semibold text-ink">
          Rate it <span className="font-normal text-ink-muted">(optional)</span>
        </span>
        <div className="flex items-center gap-3">
          <StarRating value={rating} onChange={setRating} label="Rating" size="md" showCaption />
          {rating > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setRating(0)}>
              Clear
            </Button>
          )}
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold text-ink">
          What stood out? <span className="font-normal text-ink-muted">(optional)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {feedbackTags.map((tag) => (
            <Chip key={tag} selected={tags.includes(tag)} onSelectedChange={(on) => setTags((current) => (on ? [...current, tag].slice(0, 4) : current.filter((item) => item !== tag)))}>
              {tag}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Textarea
          label="A thank-you note (optional)"
          rows={3}
          maxLength={500}
          value={thankYou}
          onChange={(event) => setThankYou(event.target.value)}
          placeholder="A kind word goes a long way."
          hint="Shown on their profile as a kind note, without your name."
        />
        <PrivacyWarning text={thankYou} />
      </div>

      {error && (
        <Callout tone="danger" role="alert">
          {error}
        </Callout>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" loading={pending} loadingText="Sending…">
          Send feedback
        </Button>
      </div>
    </form>
  );
}
