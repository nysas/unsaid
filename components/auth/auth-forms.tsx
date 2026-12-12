"use client";

import { ArrowRight, AtSign, Check, Circle, LoaderCircle, Mail, MailCheck, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { Button, ButtonLink } from "@/components/button";
import { Callout } from "@/components/callout";
import { Checkbox } from "@/components/checkbox";
import { cn } from "@/components/cn";
import { Input, PasswordInput } from "@/components/input";
import { PasswordStrength, passwordStrength } from "@/components/password-strength";
import { USERNAME_PATTERN } from "@/lib/validation";
import { authenticate, checkUsername, resendConfirmation, type FormState, type UsernameStatus } from "@/lib/auth-actions";


type Field = NonNullable<FormState["field"]>;

/**
 * React 19 resets a form after its action completes. Every field here is controlled, and the DOM
 * reset would otherwise un-check controlled checkboxes, so cancel it and keep what the user typed.
 */
const keepValues = (event: FormEvent<HTMLFormElement>) => event.preventDefault();

const signupAction = authenticate.bind(null, "signup");
const loginAction = authenticate.bind(null, "login");
const forgotAction = authenticate.bind(null, "forgot-password");
const resetAction = authenticate.bind(null, "reset-password");

/**
 * Shared state for auth forms: tracks which server error is still relevant (it hides once the
 * user edits the offending field) and focuses that field when an error arrives.
 */
function useFormErrors(state: FormState) {
  const [dismissed, setDismissed] = useState<FormState | null>(null);
  const refs = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const active = dismissed === state ? null : state;

  useEffect(() => {
    if (state.field) refs.current[state.field]?.focus();
  }, [state]);

  return {
    fieldError: (field: Field) => (active?.field === field ? active.error : undefined),
    formError: active?.error && !active.field ? active.error : undefined,
    register: (field: Field) => (node: HTMLInputElement | null) => {
      refs.current[field] = node;
    },
    clear: (field: Field) => {
      if (state.field === field) setDismissed(state);
    },
  };
}

type Availability = { value: string; status: UsernameStatus | "checking" };

/**
 * Debounced "is this username free?" lookup. Only the latest request is allowed to update the hint, so a
 * slow answer for an earlier keystroke can never overwrite the current one.
 */
function useUsernameAvailability(username: string): UsernameStatus | "checking" | "idle" {
  const [result, setResult] = useState<Availability>({ value: "", status: "unknown" });
  const valid = USERNAME_PATTERN.test(username);

  useEffect(() => {
    if (!valid) return;
    let current = true;
    const timer = setTimeout(async () => {
      setResult({ value: username, status: "checking" });
      const status = await checkUsername(username).catch((): UsernameStatus => "unknown");
      if (current) setResult({ value: username, status });
    }, 450);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [username, valid]);

  if (!valid) return "idle";
  // Until the debounce fires for this exact value, show nothing rather than a stale answer for the previous one.
  return result.value === username ? result.status : "idle";
}

function AvailabilityHint({ status, username }: { status: ReturnType<typeof useUsernameAvailability>; username: string }) {
  return (
    <span role="status" aria-live="polite" className="block min-h-5">
      {status === "checking" && (
        <span className="inline-flex items-center gap-1.5 text-ink-muted">
          <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> Checking…
        </span>
      )}
      {status === "available" && (
        <span className="inline-flex items-center gap-1.5 text-mint">
          <Check aria-hidden className="size-3.5" /> {username} is available
        </span>
      )}
      {status === "taken" && (
        <span className="inline-flex items-center gap-1.5 text-coral">
          <X aria-hidden className="size-3.5" /> {username} is taken — try another
        </span>
      )}
    </span>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Callout tone="danger" role="alert">
      {message}
    </Callout>
  );
}

/** Shown in place of the form once an email has been sent. */
function SentPanel({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center py-2 text-center">
      <div className="relative mb-5">
        <div aria-hidden className="absolute inset-0 scale-150 rounded-full bg-accent/25 blur-2xl" />
        <div aria-hidden className="pebble-accent relative flex size-16 items-center justify-center rounded-full">
          <MailCheck className="size-7" />
        </div>
      </div>
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{children}</p>
      {action && <div className="mt-6 w-full">{action}</div>}
    </div>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signupAction, {});
  const errors = useFormErrors(state);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const strength = passwordStrength(password);
  const availability = useUsernameAvailability(username);

  if (state.notice) {
    return (
      <SentPanel
        title="Check your inbox"
        action={
          <ButtonLink href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} variant="secondary" fullWidth>
            Go to log in
          </ButtonLink>
        }
      >
        {state.notice} We sent it to <strong className="text-ink">{email}</strong>. Your username <strong className="text-ink">{username}</strong> is
        saved for you.
      </SentPanel>
    );
  }

  const lengthOk = username.length >= 3 && username.length <= 24;
  const charsOk = /^[a-z0-9_]*$/.test(username);
  const usernameValid = USERNAME_PATTERN.test(username);

  return (
    <form action={action} onReset={keepValues} className="flex flex-col gap-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <FormError message={errors.formError} />

      <Input
        ref={errors.register("email")}
        label="Email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        leading={<Mail />}
        placeholder="you@example.com"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          errors.clear("email");
        }}
        error={errors.fieldError("email")}
        hint="Private. Used only to sign in and recover your account — never shown to anyone."
      />

      <Input
        ref={errors.register("username")}
        label="Username"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        maxLength={24}
        leading={<AtSign />}
        trailing={username ? <Avatar username={username} size="sm" decorative className="mr-1" /> : undefined}
        placeholder="quiet_harbor"
        value={username}
        onChange={(event) => {
          setUsername(event.target.value.toLowerCase().replace(/\s+/g, "_"));
          errors.clear("username");
        }}
        error={errors.fieldError("username") ?? (availability === "taken" ? "That username is taken. Try another one." : undefined)}
        hint={
          <div className="flex flex-col gap-1.5">
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              <Requirement met={lengthOk} touched={username.length > 0}>
                3–24 characters
              </Requirement>
              <Requirement met={charsOk && username.length > 0} failed={!charsOk} touched={username.length > 0}>
                a–z, 0–9 and _ only
              </Requirement>
            </ul>
            <AvailabilityHint status={availability} username={username} />
            <span>Don’t use your real name or anything that could identify you. {usernameValid && "Your glyph avatar is shown on the right."}</span>
          </div>
        }
      />

      <PasswordInput
        ref={errors.register("password")}
        label="Password"
        name="password"
        autoComplete="new-password"
        required
        minLength={8}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          errors.clear("password");
        }}
        error={errors.fieldError("password") ?? (strength.tooLong ? "Passwords can be at most 72 bytes." : undefined)}
        hint={<PasswordStrength password={password} />}
      />

      <div className="flex flex-col gap-2">
        <Checkbox
          ref={errors.register("guidelines")}
          id="signup-guidelines"
          name="guidelines"
          checked={agreed}
          onChange={(event) => {
            setAgreed(event.target.checked);
            errors.clear("guidelines");
          }}
          aria-invalid={errors.fieldError("guidelines") ? true : undefined}
          label={
            <>
              I’ll follow the{" "}
              <Link href="/guidelines" target="_blank" className="font-semibold text-accent underline-offset-4 hover:underline">
                community guidelines
              </Link>{" "}
              and keep things kind and anonymous.
            </>
          }
        />
        {errors.fieldError("guidelines") && <p className="pl-8 text-sm font-medium text-coral">{errors.fieldError("guidelines")}</p>}
      </div>

      <Button type="submit" size="lg" fullWidth loading={pending} loadingText="Creating your space…" trailingIcon={<ArrowRight aria-hidden />}>
        Create anonymous account
      </Button>
    </form>
  );
}

function Requirement({ met, failed, touched, children }: { met: boolean; failed?: boolean; touched: boolean; children: ReactNode }) {
  return (
    <li className={cn("inline-flex items-center gap-1.5", met ? "text-mint" : failed ? "text-coral" : "text-ink-muted")}>
      {met ? <Check aria-hidden className="size-3.5" /> : failed ? <X aria-hidden className="size-3.5" /> : <Circle aria-hidden className="size-3" />}
      {children}
      {touched && <span className="sr-only">{met ? " (met)" : " (not met)"}</span>}
    </li>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, {});
  const errors = useFormErrors(state);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resend, setResend] = useState<{ pending: boolean; result?: FormState }>({ pending: false });

  async function resendEmail() {
    setResend({ pending: true });
    setResend({ pending: false, result: await resendConfirmation(email, next).catch(() => ({ error: "We couldn’t resend the email just now. Try again shortly." })) });
  }

  return (
    <form action={action} onReset={keepValues} className="flex flex-col gap-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <FormError message={errors.formError} />
      {state.canResend && !errors.fieldError("email") && (
        <div className="flex flex-col items-start gap-2">
          <Button type="button" variant="secondary" size="sm" loading={resend.pending} loadingText="Sending…" onClick={resendEmail}>
            Resend confirmation email
          </Button>
          {resend.result?.notice && (
            <Callout tone="success" role="status">
              {resend.result.notice}
            </Callout>
          )}
          {resend.result?.error && (
            <Callout tone="danger" role="alert">
              {resend.result.error}
            </Callout>
          )}
        </div>
      )}
      <Input
        ref={errors.register("email")}
        label="Email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        leading={<Mail />}
        placeholder="you@example.com"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          errors.clear("email");
        }}
        error={errors.fieldError("email")}
      />
      <PasswordInput
        ref={errors.register("password")}
        label="Password"
        name="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          errors.clear("password");
        }}
        error={errors.fieldError("password")}
        labelAside={
          <Link href="/forgot-password" className="font-semibold text-accent underline-offset-4 hover:underline">
            Forgot password?
          </Link>
        }
      />
      <Button type="submit" size="lg" fullWidth loading={pending} loadingText="Signing in…" trailingIcon={<ArrowRight aria-hidden />}>
        Log in
      </Button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotAction, {});
  const errors = useFormErrors(state);
  const [email, setEmail] = useState("");

  if (state.notice) {
    return (
      <SentPanel
        title="Check your inbox"
        action={
          <ButtonLink href="/login" variant="secondary" fullWidth>
            Back to log in
          </ButtonLink>
        }
      >
        {state.notice}
      </SentPanel>
    );
  }

  return (
    <form action={action} onReset={keepValues} className="flex flex-col gap-5" noValidate>
      <FormError message={errors.formError} />
      <Input
        ref={errors.register("email")}
        label="Email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        leading={<Mail />}
        placeholder="you@example.com"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          errors.clear("email");
        }}
        error={errors.fieldError("email")}
        hint="We’ll email a secure link to choose a new password."
      />
      <Button type="submit" size="lg" fullWidth loading={pending} loadingText="Sending link…">
        Send reset link
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetAction, {});
  const errors = useFormErrors(state);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const strength = passwordStrength(password);
  const mismatch = confirmation.length >= Math.max(password.length, 1) && confirmation !== password;

  return (
    <form action={action} onReset={keepValues} className="flex flex-col gap-5" noValidate>
      <FormError message={errors.formError} />
      <PasswordInput
        ref={errors.register("password")}
        label="New password"
        name="password"
        autoComplete="new-password"
        required
        minLength={8}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          errors.clear("password");
        }}
        error={errors.fieldError("password") ?? (strength.tooLong ? "Passwords can be at most 72 bytes." : undefined)}
        hint={<PasswordStrength password={password} />}
      />
      <PasswordInput
        ref={errors.register("confirmation")}
        label="Confirm new password"
        name="confirmation"
        autoComplete="new-password"
        required
        value={confirmation}
        onChange={(event) => {
          setConfirmation(event.target.value);
          errors.clear("confirmation");
        }}
        error={errors.fieldError("confirmation") ?? (mismatch ? "The passwords don’t match yet." : undefined)}
        hint={!mismatch && confirmation && confirmation === password ? <span className="text-mint">Passwords match.</span> : undefined}
      />
      <Button type="submit" size="lg" fullWidth loading={pending} loadingText="Saving…">
        Update password
      </Button>
    </form>
  );
}
