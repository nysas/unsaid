"use client";

import { ArrowLeft, ArrowRight, BadgeCheck, Check, Send } from "lucide-react";
import { useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/button";
import { Callout } from "@/components/callout";
import { GlassPanel } from "@/components/glass-panel";
import { Textarea } from "@/components/textarea";
import { useRun } from "@/components/space/use-run";
import { submitAssessment } from "@/lib/actions/assessments";
import { domains, type Domain } from "@/lib/content";

const MIN = 10;
const MAX = 2000;

/** One prompt per step with a progress bar, then a submit step that lists every answer for a last look. */
export function AssessmentRunner({ domain, prompts }: { domain: Domain; prompts: string[] }) {
  const total = prompts.length;
  const [answers, setAnswers] = useState<string[]>(() => prompts.map(() => ""));
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const { run, pending } = useRun();
  const heading = useRef<HTMLHeadingElement>(null);

  const reviewing = step === total;
  const valid = (index: number) => answers[index].trim().length >= MIN;
  const allValid = answers.every((_, index) => valid(index));

  function go(next: number) {
    setError(undefined);
    setStep(next);
    // Keep keyboard and screen-reader focus at the top of the new step.
    requestAnimationFrame(() => heading.current?.focus());
  }

  if (done) {
    return (
      <GlassPanel padding="lg" className="flex flex-col items-center text-center" role="status">
        <span className="pebble-accent flex size-16 items-center justify-center rounded-full" aria-hidden>
          <BadgeCheck className="size-8" />
        </span>
        <h2 className="mt-5 font-display text-3xl italic text-ink">Submitted. Thank you.</h2>
        <p className="mt-2 max-w-md text-[0.9375rem] leading-relaxed text-ink-muted">
          A person will read your {domains[domain]} reflections, usually within a day or two, and we’ll notify you. You can already start replying in this
          topic.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <ButtonLink href="/space/help">Find questions to answer</ButtonLink>
          <ButtonLink href="/space/assessments" variant="secondary">
            Back to topics
          </ButtonLink>
        </div>
      </GlassPanel>
    );
  }

  function submit() {
    setError(undefined);
    run(() => submitAssessment(domain, answers), {
      success: false,
      onSuccess: () => setDone(true),
      onError: (message, field) => {
        setError(message);
        // A field of "2" means answer 3 needs attention.
        const index = field !== undefined ? Number.parseInt(field, 10) : NaN;
        if (Number.isInteger(index) && index >= 0 && index < total) setStep(index);
      },
    });
  }

  return (
    <GlassPanel padding="lg" className="flex flex-col gap-6">
      <div>
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold text-ink">{reviewing ? "Review & submit" : `Prompt ${step + 1} of ${total}`}</span>
          <span className="text-ink-subtle tabular-nums">{answers.filter((_, index) => valid(index)).length} of {total} answered</span>
        </div>
        <div
          role="progressbar"
          aria-label="Assessment progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.min(step, total)}
          className="h-2 overflow-hidden rounded-full bg-white/10"
        >
          <div className="pebble-accent h-full rounded-full transition-[width] duration-500 ease-(--ease-soft)" style={{ width: `${(Math.min(step + 1, total) / total) * 100}%` }} />
        </div>
      </div>

      {!reviewing ? (
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!valid(step)) return setError(`Write at least ${MIN} characters to continue.`);
            go(step + 1);
          }}
        >
          <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold leading-snug tracking-tight text-ink outline-none">
            {prompts[step]}
          </h2>
          <Textarea
            key={step}
            label="Your answer"
            rows={7}
            maxLength={MAX}
            required
            value={answers[step]}
            onChange={(event) => {
              const value = event.target.value;
              setAnswers((current) => current.map((answer, index) => (index === step ? value : answer)));
              setError(undefined);
            }}
            placeholder="Take your time. Write it like you’d say it to a friend."
            hint={`At least ${MIN} characters. Please don’t include contact details or anything that identifies you.`}
            error={error}
            autoFocus
          />
          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0} leadingIcon={<ArrowLeft aria-hidden />}>
              Back
            </Button>
            <Button type="submit" trailingIcon={<ArrowRight aria-hidden />}>
              {step === total - 1 ? "Review answers" : "Next"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-5">
          <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold tracking-tight text-ink outline-none">
            One last look
          </h2>
          <ol className="flex flex-col gap-3">
            {prompts.map((prompt, index) => (
              <li key={prompt} className="glass-subtle rounded-pebble p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold leading-snug text-ink">
                    {index + 1}. {prompt}
                  </p>
                  <Button variant="ghost" size="sm" onClick={() => go(index)}>
                    Edit
                  </Button>
                </div>
                <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{answers[index]}</p>
                {!valid(index) && <p className="mt-2 text-sm font-medium text-coral">Needs at least {MIN} characters.</p>}
              </li>
            ))}
          </ol>
          {error && (
            <Callout tone="danger" role="alert">
              {error}
            </Callout>
          )}
          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => go(total - 1)} leadingIcon={<ArrowLeft aria-hidden />}>
              Back
            </Button>
            <Button onClick={submit} disabled={!allValid} loading={pending} loadingText="Submitting…" trailingIcon={allValid ? <Send aria-hidden /> : <Check aria-hidden />}>
              Submit for review
            </Button>
          </div>
        </div>
      )}
    </GlassPanel>
  );
}
