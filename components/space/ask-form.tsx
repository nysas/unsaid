"use client";

import { EyeOff, Send, UserRound } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Textarea } from "@/components/textarea";
import { Toggle } from "@/components/toggle";
import { ContentSafetyNotices } from "@/components/safety";
import { ChoiceCards } from "@/components/space/choice-cards";
import { domainIcons, domainList } from "@/components/space/domain-meta";
import { askQuestion } from "@/lib/actions/questions";
import { domains, preferences, type Domain } from "@/lib/content";

const keepValues = (event: FormEvent<HTMLFormElement>) => event.preventDefault();
type Preference = keyof typeof preferences;

const preferenceHints: Record<Preference, string> = {
  any: "Anyone who’s qualified in this topic can reply.",
  lived: "People who’ve been through something similar.",
  trusted: "Repliers with a qualified badge or a few helpful marks.",
  mixed: "Several different viewpoints, not just one.",
};

export function AskForm({ initialDomain }: { initialDomain?: Domain }) {
  const [state, action, pending] = useActionState(askQuestion, {});
  const [domain, setDomain] = useState<Domain | "">(initialDomain ?? "");
  const [body, setBody] = useState("");
  const [hopedFor, setHopedFor] = useState("");
  const [preference, setPreference] = useState<Preference>("any");
  const [anonymous, setAnonymous] = useState(true);
  const [dismissed, setDismissed] = useState<typeof state | null>(null);
  const form = useRef<HTMLFormElement>(null);

  // Move focus to whatever the server rejected so keyboard and screen-reader users land on the fix.
  useEffect(() => {
    if (state.error) form.current?.querySelector<HTMLElement>("[aria-invalid='true'] input, textarea[aria-invalid='true'], input[aria-invalid='true']")?.focus();
  }, [state]);

  const error = dismissed === state ? undefined : state.error;
  const field = dismissed === state ? undefined : state.field;
  const clear = () => setDismissed(state);

  return (
    <form ref={form} action={action} onReset={keepValues} className="flex flex-col gap-7" noValidate>
      {error && !field && (
        <Callout tone="danger" role="alert">
          {error}
        </Callout>
      )}

      <ChoiceCards
        legend="What’s this about?"
        hint="Pick the closest topic so the right people see it."
        name="domain"
        value={domain}
        onChange={(value) => {
          setDomain(value);
          clear();
        }}
        choices={domainList.map((value) => {
          const Icon = domainIcons[value];
          return { value, label: domains[value], icon: <Icon /> };
        })}
        columns={2}
        compact
        error={field === "domain" ? error : undefined}
      />

      <div className="flex flex-col gap-2">
        <Textarea
          label="Your question"
          name="body"
          required
          rows={6}
          maxLength={4000}
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            clear();
          }}
          placeholder="Say it the way you’d say it to someone you trust. What’s happening, and what feels hard about it?"
          hint="At least 10 characters. Please leave out names, emails, phone numbers and social handles."
          error={field === "body" ? error : undefined}
        />
        <ContentSafetyNotices text={`${body}\n${hopedFor}`} />
      </div>

      <Textarea
        label="What are you hoping for? (optional)"
        name="hoped_for"
        rows={3}
        maxLength={500}
        value={hopedFor}
        onChange={(event) => {
          setHopedFor(event.target.value);
          clear();
        }}
        placeholder="Advice? A similar story? Just to feel less alone?"
        hint="Helps repliers aim their perspective."
        error={field === "hoped_for" ? error : undefined}
      />

      <ChoiceCards
        legend="Who would you like to hear from?"
        name="preference"
        value={preference}
        onChange={(value) => {
          setPreference(value);
          clear();
        }}
        choices={(Object.keys(preferences) as Preference[]).map((value) => ({ value, label: preferences[value], description: preferenceHints[value] }))}
        columns={2}
        error={field === "preference" ? error : undefined}
      />

      <div className="glass-subtle flex flex-col gap-3 rounded-pebble p-4">
        <Toggle
          name="anonymous"
          checked={anonymous}
          onCheckedChange={setAnonymous}
          label={
            <span className="inline-flex items-center gap-2">
              {anonymous ? <EyeOff aria-hidden className="size-4 text-accent" /> : <UserRound aria-hidden className="size-4 text-accent" />}
              {anonymous ? "Post anonymously" : "Show my username"}
            </span>
          }
          description={
            anonymous
              ? "Nobody can see who asked — not even your username. You’ll still get every reply."
              : "Your username will appear on this question. Your email is never shown."
          }
        />
      </div>

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-ink-subtle">
          By posting you agree to the{" "}
          <Link href="/guidelines" target="_blank" className="font-semibold text-accent underline-offset-4 hover:underline">
            community guidelines
          </Link>
          . You can post up to 5 questions an hour.
        </p>
        <Button type="submit" size="lg" loading={pending} loadingText="Posting…" trailingIcon={<Send aria-hidden />}>
          Post question
        </Button>
      </div>
    </form>
  );
}
