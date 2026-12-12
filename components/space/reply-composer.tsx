"use client";

import { HeartHandshake, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { GlassPanel } from "@/components/glass-panel";
import { ContentSafetyNotices } from "@/components/safety";
import { Textarea } from "@/components/textarea";
import { Toggle } from "@/components/toggle";
import { useRun } from "@/components/space/use-run";
import { submitPerspective } from "@/lib/actions/perspectives";

/** Compose a perspective. Replies are attributed to your username either way; `is_public` only controls your public profile. */
export function ReplyComposer({ questionId }: { questionId: string }) {
  const [body, setBody] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState<string>();
  const { run, pending } = useRun();

  return (
    <GlassPanel as="section" aria-labelledby="reply-heading" id="reply" className="scroll-mt-6">
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          setError(undefined);
          run(() => submitPerspective(questionId, body, isPublic), {
            onSuccess: () => setBody(""),
            onError: (message) => setError(message),
          });
        }}
      >
        <div className="flex items-start gap-3">
          <span className="glass-pebble flex size-10 shrink-0 items-center justify-center rounded-full text-accent" aria-hidden>
            <HeartHandshake className="size-5" />
          </span>
          <div>
            <h2 id="reply-heading" className="text-lg font-semibold tracking-tight text-ink">
              Share a perspective
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
              Say what’s true for you, kindly. You’re not here to diagnose or fix — you’re here to be a thoughtful voice.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Textarea
            label="Your perspective"
            rows={6}
            maxLength={4000}
            required
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              setError(undefined);
            }}
            placeholder="What has your experience taught you? What would you have wanted to hear?"
            hint="At least 10 characters. Please don’t share contact details or social handles."
            error={error}
          />
          <ContentSafetyNotices text={body} />
        </div>
        <Toggle
          checked={isPublic}
          onCheckedChange={setIsPublic}
          label="Show this on my public profile"
          description="Your reply here always carries your username. This only decides whether it’s also listed on your profile page, without the question."
        />
        <Callout tone="info" icon={null}>
          Perspectives are shared by peers, not professionals — they’re not medical, legal or financial advice.
        </Callout>
        <div className="flex justify-end">
          <Button type="submit" loading={pending} loadingText="Sharing…" trailingIcon={<Send aria-hidden />}>
            Share perspective
          </Button>
        </div>
      </form>
    </GlassPanel>
  );
}
