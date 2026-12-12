import { ClipboardCheck, Flag, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "@/components/cn";
import { EmptyState } from "@/components/empty-state";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { AssessmentCard, ReportCard } from "@/components/space/admin-queues";
import { first, type SearchParams } from "@/lib/search-params";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin" };

const filters = [
  { value: "pending", label: "Pending" },
  { value: "qualified", label: "Qualified" },
  { value: "not_qualified", label: "Not qualified" },
] as const;

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireAdmin("/space/admin");
  // Non-admins get a 404 so the surface isn't advertised.
  if (!admin) notFound();
  const requested = first((await searchParams).status);
  const status = filters.find((filter) => filter.value === requested)?.value ?? "pending";

  const [stats, reports, assessments] = await Promise.all([
    admin.db.rpc("admin_stats"),
    admin.db.rpc("admin_report_queue"),
    admin.db.rpc("admin_assessment_queue", { p_status: status }),
  ]);
  if (stats.error || reports.error || assessments.error) throw new Error("Could not load the admin queues");
  const s = stats.data?.[0];
  const statCards = [
    { label: "People", value: s?.user_count },
    { label: "Questions", value: s?.question_count },
    { label: "Perspectives", value: s?.perspective_count },
    { label: "Qualified repliers", value: s?.qualified_repliers },
    { label: "Pending assessments", value: s?.pending_assessments, alert: (s?.pending_assessments ?? 0) > 0 },
    { label: "Open reports", value: s?.unresolved_reports, alert: (s?.unresolved_reports ?? 0) > 0 },
    { label: "Hidden items", value: s?.hidden_items },
  ];

  return (
    <>
      <PageHeader title="Admin" eyebrow="Moderation" description="Keep things kind. Everything here is visible only to admins." />

      <section aria-label="Overview" className="mb-10">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className="glass rounded-pebble p-4">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">{card.label}</dt>
              <dd className={cn("mt-1.5 text-3xl font-semibold tabular-nums", card.alert ? "text-honey" : "text-ink")}>{card.value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="reports" aria-labelledby="reports-heading" className="mb-12 scroll-mt-6">
        <h2 id="reports-heading" className="mb-4 flex items-center gap-2 font-display text-3xl italic text-ink">
          <Flag aria-hidden className="size-6 text-accent" /> Reports
        </h2>
        {(reports.data ?? []).length === 0 ? (
          <GlassPanel>
            <EmptyState icon={<ShieldCheck />} title="No open reports" description="Nothing is waiting for review. Nice." />
          </GlassPanel>
        ) : (
          <ul className="flex flex-col gap-4">
            {(reports.data ?? []).map((item) => (
              <li key={`${item.item_type}-${item.item_id}`}>
                <ReportCard item={item} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="assessments" aria-labelledby="assessments-heading" className="scroll-mt-6">
        <h2 id="assessments-heading" className="mb-4 flex items-center gap-2 font-display text-3xl italic text-ink">
          <ClipboardCheck aria-hidden className="size-6 text-accent" /> Assessments
        </h2>
        <nav aria-label="Assessment status" className="mb-5">
          <ul className="flex flex-wrap gap-2">
            {filters.map((filter) => (
              <li key={filter.value}>
                <Link
                  href={`/space/admin?status=${filter.value}#assessments`}
                  aria-current={filter.value === status ? "true" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium transition active:scale-[0.97]",
                    filter.value === status ? "pebble-accent" : "glass-pebble text-ink hover:bg-white/12",
                  )}
                >
                  {filter.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {(assessments.data ?? []).length === 0 ? (
          <GlassPanel>
            <EmptyState icon={<ClipboardCheck />} title={status === "pending" ? "Nothing to review" : "Nothing here"} description={status === "pending" ? "All assessments have been reviewed." : "No assessments with this status yet."} />
          </GlassPanel>
        ) : (
          <ul className="flex flex-col gap-4">
            {(assessments.data ?? []).map((item) => (
              <li key={item.attempt_id}>
                <AssessmentCard item={item} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
