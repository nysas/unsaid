import { BadgeCheck, Heart, MessageSquareQuote, ScrollText, Settings, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Badge, QualifiedBadge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { MyPerspectives, type OwnPerspective } from "@/components/space/my-perspectives";
import { ProfileEditor } from "@/components/space/profile-editor";
import { RelativeTime } from "@/components/space/relative-time";
import { StarRating } from "@/components/star-rating";
import { Tabs } from "@/components/tabs";
import { domains } from "@/lib/content";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage() {
  const { db, profile } = await requireMember("/space/profile");

  const [reputation, attempts, perspectives, feedback] = await Promise.all([
    db.from("my_reputation").select("*").maybeSingle(),
    db.from("assessment_attempts").select("domain, status").order("domain"),
    db.from("perspectives").select("id, question_id, body, is_public, status, helpful_count, created_at").order("created_at", { ascending: false }).limit(50),
    db.from("received_feedback").select("*").order("created_at", { ascending: false }).limit(50),
  ]);
  if (reputation.error || attempts.error || perspectives.error || feedback.error) throw new Error("Could not load your profile");

  const rep = reputation.data;
  const myPerspectives = perspectives.data ?? [];
  const received = feedback.data ?? [];
  const snippetById = new Map(myPerspectives.map((item) => [item.id, item.body]));

  // The domain of each reply lives on its question; the browse view has it for open questions.
  const questionIds = [...new Set(myPerspectives.map((item) => item.question_id))];
  const domainByQuestion = new Map<string, keyof typeof domains>();
  if (questionIds.length) {
    const { data } = await db.from("browse_questions").select("id, domain").in("id", questionIds);
    for (const row of data ?? []) domainByQuestion.set(row.id, row.domain);
  }
  const ownRows: OwnPerspective[] = myPerspectives.map((item) => ({ ...item, domain: domainByQuestion.get(item.question_id) ?? null }));

  const qualified = (attempts.data ?? []).filter((attempt) => attempt.status === "qualified");
  const pending = (attempts.data ?? []).filter((attempt) => attempt.status === "pending");
  const kindNotes = rep?.kind_notes ?? [];

  return (
    <>
      <PageHeader
        title="Your profile"
        actions={
          <>
            <ButtonLink href="/space/settings" variant="secondary" size="sm" leadingIcon={<Settings aria-hidden />}>
              Settings
            </ButtonLink>
            <ButtonLink href={`/u/${profile.username}`} variant="ghost" size="sm">
              View public page
            </ButtonLink>
          </>
        }
      />

      <GlassPanel padding="lg" className="flex flex-col gap-6">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <Avatar username={profile.username} seed={profile.avatar_seed} size="xl" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-semibold tracking-tight text-ink">{profile.username}</h2>
            <p className="mt-1 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-muted">{profile.bio || "No bio yet — add a line about what you bring to a conversation."}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {profile.wants_to_ask && <Badge>Asks</Badge>}
              {profile.wants_to_help && <Badge>Helps</Badge>}
              {qualified.map((attempt) => (
                <QualifiedBadge key={attempt.domain} label={`Qualified · ${domains[attempt.domain]}`} />
              ))}
              {pending.map((attempt) => (
                <Badge key={attempt.domain} tone="warning">
                  {domains[attempt.domain]} · in review
                </Badge>
              ))}
            </div>
          </div>
          <ProfileEditor username={profile.username} bio={profile.bio} avatarSeed={profile.avatar_seed} />
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Average rating">
            {rep?.avg_rating != null ? (
              <span className="flex flex-col gap-1">
                <span className="text-2xl font-semibold tabular-nums text-ink">{rep.avg_rating.toFixed(1)}</span>
                <StarRating value={rep.avg_rating} size="sm" />
              </span>
            ) : (
              <span className="text-2xl font-semibold text-ink-subtle">—</span>
            )}
          </Stat>
          <Stat label="Found helpful">
            <span className="text-2xl font-semibold tabular-nums text-ink">{rep?.helpfulness_pct != null ? `${Math.round(rep.helpfulness_pct)}%` : "—"}</span>
          </Stat>
          <Stat label="Helpful marks">
            <span className="text-2xl font-semibold tabular-nums text-ink">{rep?.helpful_count ?? 0}</span>
          </Stat>
          <Stat label="Ratings">
            <span className="text-2xl font-semibold tabular-nums text-ink">{rep?.rating_count ?? 0}</span>
          </Stat>
        </dl>
      </GlassPanel>

      <div className="mt-8">
        <Tabs
          label="Your activity"
          fullWidth
          tabs={[
            {
              id: "perspectives",
              label: "Perspectives",
              icon: <MessageSquareQuote aria-hidden className="size-4" />,
              count: ownRows.length || undefined,
              content: (
                <div id="perspectives" className="scroll-mt-6">
                  {ownRows.length === 0 ? (
                    <GlassPanel>
                      <EmptyState
                        icon={<MessageSquareQuote />}
                        title="No perspectives yet"
                        description="When you reply to someone, it shows up here. You decide whether each one is listed on your public profile."
                        action={<ButtonLink href="/space/help">Find questions to answer</ButtonLink>}
                      />
                    </GlassPanel>
                  ) : (
                    <MyPerspectives items={ownRows} />
                  )}
                </div>
              ),
            },
            {
              id: "feedback",
              label: "Feedback",
              icon: <Heart aria-hidden className="size-4" />,
              count: received.length || undefined,
              content: (
                <div id="feedback" className="scroll-mt-6">
                  {received.length === 0 ? (
                    <GlassPanel>
                      <EmptyState icon={<Heart />} title="No feedback yet" description="Feedback on your perspectives arrives here, always without the sender’s name." />
                    </GlassPanel>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {received.map((item) => (
                        <li key={item.id}>
                          <GlassPanel as="article" variant="subtle" padding="sm" className="flex flex-col gap-2 sm:p-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge tone={item.helpful ? "success" : "neutral"}>{item.helpful ? "Helpful" : "Not helpful"}</Badge>
                              {item.from_asker && <Badge tone="accent" title="From the person who asked the question">From the asker</Badge>}
                              {item.rating !== null && <StarRating value={item.rating} size="sm" />}
                              <RelativeTime iso={item.created_at} className="ml-auto text-xs text-ink-subtle" />
                            </div>
                            {item.tags.length > 0 && (
                              <p className="flex flex-wrap gap-1.5">
                                {item.tags.map((tag) => (
                                  <Badge key={tag} tone="info">
                                    {tag}
                                  </Badge>
                                ))}
                              </p>
                            )}
                            {item.thank_you && <p className="whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink">“{item.thank_you}”</p>}
                            {snippetById.get(item.perspective_id) && (
                              <p className="line-clamp-1 text-xs text-ink-subtle">On your reply: {snippetById.get(item.perspective_id)}</p>
                            )}
                          </GlassPanel>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ),
            },
            {
              id: "notes",
              label: "Kind notes",
              icon: <Star aria-hidden className="size-4" />,
              count: kindNotes.length || undefined,
              content: (
                <div id="notes" className="scroll-mt-6">
                  {kindNotes.length === 0 ? (
                    <GlassPanel>
                      <EmptyState icon={<ScrollText />} title="No kind notes yet" description="Thank-you notes from the people you help appear here, newest first." />
                    </GlassPanel>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {kindNotes.map((note, index) => (
                        <li key={`${index}-${note.slice(0, 12)}`}>
                          <GlassPanel as="blockquote" variant="subtle" padding="md" className="whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink">
                            “{note}”
                          </GlassPanel>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ),
            },
          ]}
        />
      </div>

      <p className="mt-8 text-center text-sm text-ink-subtle">
        Looking for your questions?{" "}
        <Link href="/space/questions" className="font-semibold text-accent underline-offset-4 hover:underline">
          See what you’ve asked
        </Link>
        {qualified.length === 0 && (
          <>
            {" "}
            or{" "}
            <Link href="/space/assessments" className="font-semibold text-accent underline-offset-4 hover:underline">
              earn a <BadgeCheck aria-hidden className="inline size-3.5" /> Qualified badge
            </Link>
          </>
        )}
        .
      </p>
    </>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="glass-subtle rounded-pebble p-4">
      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">{label}</dt>
      <dd className="mt-1.5">{children}</dd>
    </div>
  );
}
