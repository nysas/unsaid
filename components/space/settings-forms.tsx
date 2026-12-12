"use client";

import { Lock, LogOut, ShieldAlert } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Dialog } from "@/components/dialog";
import { GlassPanel } from "@/components/glass-panel";
import { Input, PasswordInput } from "@/components/input";
import { PasswordStrength, passwordStrength } from "@/components/password-strength";
import { ThemePicker } from "@/components/theme-switcher";
import { Toggle } from "@/components/toggle";
import { useToast } from "@/components/toast";
import { useRun } from "@/components/space/use-run";
import { changePassword, deleteAccount } from "@/lib/actions/account";
import { updateNotificationPrefs, updateRoles, saveTheme } from "@/lib/actions/profile";
import { signOut } from "@/lib/auth-actions";

const keepValues = (event: FormEvent<HTMLFormElement>) => event.preventDefault();

export function SettingsSection({ id, title, description, children, tone }: { id?: string; title: string; description?: ReactNode; children: ReactNode; tone?: "danger" }) {
  return (
    <GlassPanel as="section" id={id} aria-labelledby={`${id ?? title}-heading`} className="flex scroll-mt-6 flex-col gap-5">
      <header>
        <h2 id={`${id ?? title}-heading`} className={tone === "danger" ? "text-lg font-semibold text-coral" : "text-lg font-semibold tracking-tight text-ink"}>
          {title}
        </h2>
        {description && <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p>}
      </header>
      {children}
    </GlassPanel>
  );
}

export function NotificationSettings({ perspectives, feedback }: { perspectives: boolean; feedback: boolean }) {
  const [values, setValues] = useState({ perspectives, feedback });
  const { run, pending } = useRun();
  const { toast } = useToast();

  function change(key: "perspectives" | "feedback", next: boolean) {
    setValues((current) => ({ ...current, [key]: next }));
    run(() => updateNotificationPrefs(key === "perspectives" ? { notifyPerspectives: next } : { notifyFeedback: next }), {
      success: "Saved.",
      onError: (message) => {
        setValues((current) => ({ ...current, [key]: !next }));
        toast({ title: "That didn’t save", description: message, tone: "error" });
      },
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <Toggle
        label="Replies to my questions"
        description="Tell me when someone shares a perspective on a question I asked."
        checked={values.perspectives}
        disabled={pending}
        onCheckedChange={(next) => change("perspectives", next)}
      />
      <Toggle
        label="Helpful marks on my perspectives"
        description="Tell me when someone finds something I wrote helpful."
        checked={values.feedback}
        disabled={pending}
        onCheckedChange={(next) => change("feedback", next)}
      />
      <Toggle
        label={
          <span className="inline-flex items-center gap-1.5">
            <Lock aria-hidden className="size-3.5 text-ink-muted" />
            Removals and assessment results
          </span>
        }
        description="Always on. If a moderator removes something of yours, or a reviewer finishes your assessment, you’ll always be told."
        checked
        disabled
      />
    </div>
  );
}

export function RoleSettings({ wantsToAsk, wantsToHelp }: { wantsToAsk: boolean; wantsToHelp: boolean }) {
  const [values, setValues] = useState({ ask: wantsToAsk, help: wantsToHelp });
  const { run, pending } = useRun();
  const { toast } = useToast();

  function change(next: { ask: boolean; help: boolean }) {
    const previous = values;
    setValues(next);
    run(() => updateRoles({ wantsToAsk: next.ask, wantsToHelp: next.help }), {
      success: "Saved.",
      onError: (message) => {
        setValues(previous);
        toast({ title: "That didn’t save", description: message, tone: "error" });
      },
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <Toggle label="I’d like to ask questions" description="Just a preference — you can always ask and reply either way." checked={values.ask} disabled={pending} onCheckedChange={(ask) => change({ ...values, ask })} />
      <Toggle label="I’d like to help others" description="Shows on your profile that you’re here to share perspectives." checked={values.help} disabled={pending} onCheckedChange={(help) => change({ ...values, help })} />
    </div>
  );
}

export function AppearanceSettings() {
  return <ThemePicker columns={4} label="Theme" onChange={(theme) => void saveTheme(theme)} />;
}

export function ChangePasswordForm({ email }: { email?: string }) {
  const [state, action, pending] = useActionState(changePassword, {});
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [dismissed, setDismissed] = useState<typeof state | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const strength = passwordStrength(password);

  // After a successful change, empty the fields (adjusting state while rendering avoids an extra effect pass).
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.notice) {
      setCurrent("");
      setPassword("");
      setConfirmation("");
    }
  }

  useEffect(() => {
    if (state.error) form.current?.querySelector<HTMLElement>("input[aria-invalid='true']")?.focus();
  }, [state]);

  const shown = dismissed === state ? {} : state;
  const clear = () => setDismissed(state);

  return (
    <form ref={form} action={action} onReset={keepValues} className="flex flex-col gap-5" noValidate>
      {email && <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />}
      {shown.notice && (
        <Callout tone="success" role="status">
          {shown.notice}
        </Callout>
      )}
      {shown.error && !shown.field && (
        <Callout tone="danger" role="alert">
          {shown.error}
        </Callout>
      )}
      <PasswordInput
        label="Current password"
        name="current"
        autoComplete="current-password"
        value={current}
        onChange={(event) => {
          setCurrent(event.target.value);
          clear();
        }}
        error={shown.field === "current" ? shown.error : undefined}
      />
      <PasswordInput
        label="New password"
        name="password"
        autoComplete="new-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          clear();
        }}
        error={shown.field === "password" ? shown.error : strength.tooLong ? "Passwords can be at most 72 bytes." : undefined}
        hint={<PasswordStrength password={password} />}
      />
      <PasswordInput
        label="Confirm new password"
        name="confirmation"
        autoComplete="new-password"
        value={confirmation}
        onChange={(event) => {
          setConfirmation(event.target.value);
          clear();
        }}
        error={shown.field === "confirmation" ? shown.error : undefined}
      />
      <div>
        <Button type="submit" loading={pending} loadingText="Updating…">
          Update password
        </Button>
      </div>
    </form>
  );
}

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" variant="secondary" leadingIcon={<LogOut aria-hidden />}>
        Sign out
      </Button>
    </form>
  );
}

export function DeleteAccount({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div>
        <Button variant="danger" leadingIcon={<ShieldAlert aria-hidden />} onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Delete your account?"
        description="This permanently deletes your account, your questions, your perspectives and everything attached to them — including other people’s replies to your questions. There is no undo."
      >
        {open && <DeleteForm username={username} onCancel={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

function DeleteForm({ username, onCancel }: { username: string; onCancel: () => void }) {
  const [state, action, pending] = useActionState(deleteAccount, {});
  const [typed, setTyped] = useState("");
  const matches = typed.trim().toLowerCase() === username;
  return (
    <form action={action} onReset={keepValues} className="flex flex-col gap-4 pb-2" noValidate>
      <Input
        label={`Type ${username} to confirm`}
        name="confirmation"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        error={state.field === "confirmation" ? state.error : undefined}
      />
      {state.error && !state.field && (
        <Callout tone="danger" role="alert">
          {state.error}
        </Callout>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Keep my account
        </Button>
        <Button type="submit" variant="danger" disabled={!matches} loading={pending} loadingText="Deleting…">
          Delete forever
        </Button>
      </div>
    </form>
  );
}
