import { BadgeCheck, Heart, MessageSquareQuote, Star, VenetianMask } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { QualifiedBadge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { GlassPanel } from "@/components/glass-panel";
import { NavBar } from "@/components/nav-bar";
import { CrisisSupport } from "@/components/safety";
import { DomainTag } from "@/components/space/domain-meta";
import { RelativeTime } from "@/components/space/relative-time";
import { SiteFooter } from "@/components/site-footer";
import { StarRating } from "@/components/star-rating";
import { domains } from "@/lib/content";
import { plural } from "@/lib/format";
import type { Params } from "@/lib/search-params";
import { getViewer } from "@/lib/session";
import { database } from "@/lib/supabase";
import { USERNAME_PATTERN } from "@/lib/validation";

type Props = { params: Params<{ username: string }> };

async function loadPublicProfile(raw: string) {
  const username = decodeURIComponent(raw).toLowerCase();
  if (!USERNAME_PATTERN.test(username)) return { status: "missing" as const };
  const db = await database();
  if (!db) return { status: "unavailable" as const };
  const [profile, perspectives] = await Promise.all([
    db.from("public_profiles").select("*").eq("username", username).maybeSingle(),
    db.from("public_perspectives").select("*").eq("username", username).order("created_at", { ascending: false }).limit(20),
  ]);
  if (profile.error) return { status: "unavailable" as const };
  if (!profile.data) return { status: "missing" as const };
  return { status: "ok" as const, profile: profile.data, perspectives: perspectives.data ?? [] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return { title: `${decodeURIComponent(username)}`, description: "A perspective-sharer on Unsaid.", robots: { index: false } };
}

export default async function PublicProfilePage({ params }: Props) {
  const { username } = await params;
  const [result, viewer] = await Promise.all([loadPublicProfile(username), getViewer()]);
  if (result.status === "missing") notFound();

  return (
    <>
      <NavBar signedIn={!!viewer} next={`/u/${decodeURIComponent(username)}`} />
      <main id="main" className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
        {result.status === "unavailable" ? (
          <GlassPanel>
            <EmptyState icon={<VenetianMask />} title="Profiles are unavailable right now" description="We couldn’t load this profile. Please try again in a moment." action={<ButtonLink href={`/u/${username}`}>Try again</ButtonLink>} />
          </GlassPanel>
        ) : (
          <Profile profile={result.profile} perspectives={result.perspectives} />
        )}
        <CrisisSupport variant="compact" />
      </main>
      <SiteFooter />
    </>
  );
}

function Profile({ profile, perspectives }: { profile: NonNullable<Awaited<ReturnType<typeof loadPublicProfile>> & { status: "ok" }>["profile"]; perspectives: { id: string; domain: keyof typeof domains; body: string; created_at: string; helpful_count: number }[] }) {
  return (
    <>
      <GlassPanel padding="lg" className="flex flex-col gap-6">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <Avatar username={profile.username} seed={profile.avatar_seed} size="xl" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-4xl italic leading-tight text-ink sm:text-5xl">{profile.username}</h1>
            <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-muted">{profile.bio || "This person hasn’t added a bio."}</p>
          </div>
        </div>

        {profile.domains.length > 0 && (
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">Shares perspectives on</h2>
            <ul className="flex flex-wrap items-center gap-2">
              {profile.domains.map((domain) => (
                <li key={domain} className="flex items-center gap-1.5">
                  <DomainTag domain={domain} size="md" />
                  {profile.qualified_domains.includes(domain) && <QualifiedBadge label="Qualified" />}
                </li>
              ))}
            </ul>
          </div>
        )}

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="glass-subtle rounded-pebble p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">Rating</dt>
            <dd className="mt-1.5">
              {profile.avg_rating !== null ? (
                <span className="flex flex-col gap-1">
                  <span className="text-2xl font-semibold tabular-nums text-ink">{profile.avg_rating.toFixed(1)}</span>
                  <StarRating value={profile.avg_rating} size="sm" />
                </span>
              ) : (
                <span className="text-2xl font-semibold text-ink-subtle">—</span>
              )}
            </dd>
          </div>
          <div className="glass-subtle rounded-pebble p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">Found helpful</dt>
            <dd className="mt-1.5 text-2xl font-semibold tabular-nums text-ink">{profile.helpfulness_pct !== null ? `${Math.round(profile.helpfulness_pct)}%` : "—"}</dd>
          </div>
          <div className="glass-subtle rounded-pebble p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">Perspectives</dt>
            <dd className="mt-1.5 text-2xl font-semibold tabular-nums text-ink">{profile.perspective_count}</dd>
          </div>
          <div className="glass-subtle rounded-pebble p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">Helpful marks</dt>
            <dd className="mt-1.5 text-2xl font-semibold tabular-nums text-ink">{profile.helpful_count}</dd>
          </div>
        </dl>
        {profile.rating_count > 0 && (
          <p className="-mt-2 inline-flex items-center gap-1.5 text-xs text-ink-subtle">
            <Star aria-hidden className="size-3.5" /> Based on {plural(profile.rating_count, "rating")} from the people they’ve helped.
          </p>
        )}
      </GlassPanel>

      <section aria-labelledby="public-perspectives">
        <h2 id="public-perspectives" className="mb-4 flex items-center gap-2 font-display text-3xl italic text-ink">
          <MessageSquareQuote aria-hidden className="size-6 text-accent" /> Perspectives
        </h2>
        {perspectives.length === 0 ? (
          <GlassPanel>
            <EmptyState icon={<BadgeCheck />} title="Nothing shared publicly yet" description="This person hasn’t chosen to list any perspectives on their profile." />
          </GlassPanel>
        ) : (
          <ul className="flex flex-col gap-4">
            {perspectives.map((item) => (
              <li key={item.id}>
                <GlassPanel as="article" className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <DomainTag domain={item.domain} />
                    <RelativeTime iso={item.created_at} className="ml-auto text-xs text-ink-subtle" />
                  </div>
                  <p className="whitespace-pre-line text-[1rem] leading-relaxed text-ink">{item.body}</p>
                  <p className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
                    <Heart aria-hidden className="size-4" />
                    {item.helpful_count === 0 ? "Not marked helpful yet" : `${plural(item.helpful_count, "person", "people")} found this helpful`}
                  </p>
                </GlassPanel>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
