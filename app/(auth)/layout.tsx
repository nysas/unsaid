import { EyeOff, HeartHandshake, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { NavBar } from "@/components/nav-bar";
import { CrisisSupport } from "@/components/safety";

const promises = [
  { icon: EyeOff, text: "Your email is never shown. Your name is never asked for." },
  { icon: ShieldCheck, text: "Contact details are flagged before anything is posted." },
  { icon: HeartHandshake, text: "Real people, offering perspective — gently." },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <NavBar hideAuth />
      <main id="main" className="mx-auto grid min-h-[calc(100dvh-5rem)] max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16">
        <aside className="hidden lg:block">
          <p className="font-display text-6xl italic leading-[1.02] tracking-tight text-glow">
            Your story.
            <br />
            <span className="text-accent-gradient">Nobody’s name.</span>
          </p>
          <ul className="mt-10 flex max-w-md flex-col gap-4">
            {promises.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[0.9375rem] text-ink-muted">
                <span className="glass-pebble flex size-10 shrink-0 items-center justify-center rounded-full text-accent">
                  <Icon aria-hidden className="size-[1.125rem]" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <CrisisSupport variant="compact" className="mt-12" />
        </aside>
        <div className="w-full">{children}</div>
      </main>
    </>
  );
}
