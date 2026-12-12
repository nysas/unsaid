import { cn } from "@/components/cn";

const MAX_BYTES = 72;

/** Lightweight strength estimate (0–4) plus the UTF-8 byte length, which Supabase caps at 72. */
export function passwordStrength(password: string) {
  const bytes = new TextEncoder().encode(password).length;
  if (!password) return { score: 0, label: "", tip: "Use 12 or more characters — a short phrase works well.", bytes, tooLong: false };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (password.length >= 16) score++;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(password)).length;
  if (variety >= 3) score++;
  if (/^(.)\1+$/.test(password) || /(password|qwerty|123456|abcdef|letmein|unsaid)/i.test(password)) score = Math.min(score, 1);
  if (password.length < 8) score = 0;
  score = Math.min(score, 4);
  const labels = ["Too short", "Weak", "Okay", "Strong", "Very strong"];
  const tips = [
    `${8 - Math.min(password.length, 8)} more character${8 - password.length === 1 ? "" : "s"} to go.`,
    "Try a longer phrase, or mix in numbers and symbols.",
    "Good start — a few more characters makes it much stronger.",
    "Nice and sturdy.",
    "Excellent.",
  ];
  const tooLong = bytes > MAX_BYTES;
  return { score, label: labels[score], tip: tooLong ? `Too long: ${bytes}/${MAX_BYTES} bytes. Emoji and accented letters use several bytes each.` : tips[score], bytes, tooLong };
}

const colors = ["bg-coral", "bg-coral", "bg-honey", "bg-mint", "bg-accent"];

/** Four-segment meter with a text label and tip. Put inside an Input's `hint` so it's announced via aria-describedby. */
export function PasswordStrength({ password, className }: { password: string; className?: string }) {
  const { score, label, tip, tooLong } = passwordStrength(password);
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-300",
              password && (tooLong ? "bg-coral" : segment <= Math.max(score, 1) ? colors[score] : "bg-white/12"),
              !password && "bg-white/12",
            )}
          />
        ))}
      </div>
      <span className={cn(tooLong && "text-coral")}>
        {label && !tooLong && <span className="font-semibold text-ink">{label}. </span>}
        {tip}
      </span>
    </div>
  );
}
