"use client";

import { ArrowRight, HandHeart, MessagesSquare, PenLine } from "lucide-react";
import { useActionState, useState, type FormEvent } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { PrivacyWarning } from "@/components/safety";
import { ThemePicker } from "@/components/theme-switcher";
import { useTheme } from "@/components/theme-provider";
import { Textarea } from "@/components/textarea";
import { AvatarPicker } from "@/components/space/avatar-picker";
import { ChoiceCards } from "@/components/space/choice-cards";
import { completeOnboarding } from "@/lib/actions/profile";

const keepValues = (event: FormEvent<HTMLFormElement>) => event.preventDefault();
type Intent = "ask" | "help" | "both";

/** First-run setup: how you'd like to start, your mark, an optional bio and a theme. Everything can be changed later. */
export function OnboardingForm({ username, avatarSeed, bio }: { username: string; avatarSeed: string; bio: string }) {
  const [state, action, pending] = useActionState(completeOnboarding, {});
  const [intent, setIntent] = useState<Intent | "">("");
  const [seed, setSeed] = useState(avatarSeed);
  const [about, setAbout] = useState(bio);
  const [dismissed, setDismissed] = useState<typeof state | null>(null);
  const { theme } = useTheme();

  const shown = dismissed === state ? {} : state;
  const clear = () => setDismissed(state);

  return (
    <form action={action} onReset={keepValues} className="flex flex-col gap-8" noValidate>
      {shown.error && !shown.field && (
        <Callout tone="danger" role="alert">
          {shown.error}
        </Callout>
      )}

      <ChoiceCards
        legend="How would you like to start?"
        hint="Not a commitment — you can do both later, and change this in Settings."
        name="intent"
        value={intent}
        onChange={(value) => {
          setIntent(value);
          clear();
        }}
        columns={3}
        choices={[
          { value: "ask", label: "I’d like to ask", description: "Share something and hear perspectives.", icon: <PenLine /> },
          { value: "help", label: "I’d like to help", description: "Offer a perspective to others.", icon: <HandHeart /> },
          { value: "both", label: "Both", description: "Ask and help — whatever the day calls for.", icon: <MessagesSquare /> },
        ]}
        error={shown.field === "intent" ? shown.error : undefined}
      />

      <div className="flex items-center gap-4">
        <Avatar username={username} seed={seed} size="lg" decorative />
        <div>
          <p className="text-sm text-ink-muted">You’ll appear as</p>
          <p className="text-lg font-semibold text-ink">{username}</p>
        </div>
      </div>
      <AvatarPicker username={username} initial={avatarSeed} value={seed} onChange={setSeed} />

      <div className="flex flex-col gap-2">
        <Textarea
          label="About you (optional)"
          name="bio"
          rows={3}
          maxLength={500}
          value={about}
          onChange={(event) => {
            setAbout(event.target.value);
            clear();
          }}
          placeholder="What do you bring to a conversation? No names or contact details."
          error={shown.field === "bio" ? shown.error : undefined}
        />
        <PrivacyWarning text={about} />
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-ink">Pick a mood</p>
        <ThemePicker columns={4} label="Theme" />
        <input type="hidden" name="theme" value={theme} />
      </div>

      <Button type="submit" size="lg" fullWidth loading={pending} loadingText="Setting up your space…" trailingIcon={<ArrowRight aria-hidden />}>
        Enter your space
      </Button>
    </form>
  );
}
