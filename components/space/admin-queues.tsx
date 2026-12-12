"use client";

import { Check, RotateCcw, ShieldCheck, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Dialog } from "@/components/dialog";
import { GlassPanel } from "@/components/glass-panel";
import { DomainTag } from "@/components/space/domain-meta";
import { RelativeTime } from "@/components/space/relative-time";
import { useRun } from "@/components/space/use-run";
import { Textarea } from "@/components/textarea";
import { moderateItem, reviewAssessment } from "@/lib/actions/admin";
import type { Domain } from "@/lib/content";
import { plural } from "@/lib/format";

export type ReportItem = {
  item_type: "question" | "perspective";
  item_id: string;
  body: string;
  status: "open" | "hidden" | "removed";
  report_count: number;
  reasons: string[];
  last_report_at: string | null;
};

export function ReportCard({ item }: { item: ReportItem }) {
  const { run, pending } = useRun();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string>();
  const reasons = [...new Set(item.reasons)];

  return (
    <GlassPanel as="article" className="flex flex-col gap-3" padding="md">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={item.item_type === "question" ? "info" : "accent"}>{item.item_type === "question" ? "Question" : "Perspective"}</Badge>
        {item.status === "hidden" && <Badge tone="warning">Auto-hidden</Badge>}
        {item.status === "removed" && <Badge tone="danger">Removed</Badge>}
        <Badge tone="danger">{plural(item.report_count, "report")}</Badge>
        {item.last_report_at && <RelativeTime iso={item.last_report_at} className="ml-auto text-xs text-ink-subtle" />}
      </div>
      <p className="whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink">{item.body}</p>
      {reasons.length > 0 && (
        <p className="flex flex-wrap gap-1.5" aria-label="Reasons reported">
          {reasons.map((reason) => (
            <Badge key={reason} tone="neutral">
              {reason}
            </Badge>
          ))}
        </p>
      )}
      {error && (
        <Callout tone="danger" role="alert">
          {error}
        </Callout>
      )}
      <div className="flex flex-wrap gap-2 border-t border-white/8 pt-3">
        <Button
          variant="secondary"
          size="sm"
          disabled={pending}
          leadingIcon={<RotateCcw aria-hidden />}
          onClick={() => {
            setError(undefined);
            run(() => moderateItem(item.item_type, item.item_id, "restore"), { onError: setError });
          }}
        >
          Restore &amp; dismiss
        </Button>
        <Button variant="danger" size="sm" disabled={pending} leadingIcon={<Trash2 aria-hidden />} onClick={() => setConfirm(true)}>
          Remove
        </Button>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title="Remove this content?"
        description="It disappears for everyone and the author is notified. Reports on it are resolved."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={pending}
              loadingText="Removing…"
              onClick={() => run(() => moderateItem(item.item_type, item.item_id, "remove"), { onSuccess: () => setConfirm(false), onError: (message) => { setConfirm(false); setError(message); } })}
            >
              Remove
            </Button>
          </>
        }
      />
    </GlassPanel>
  );
}

export type AssessmentItem = {
  attempt_id: string;
  username: string;
  domain: Domain;
  status: "pending" | "qualified" | "not_qualified";
  reviewer_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  prompts: string[];
  answers: string[];
};

const statusTone = { pending: "warning", qualified: "success", not_qualified: "danger" } as const;
const statusLabel = { pending: "Pending", qualified: "Qualified", not_qualified: "Not qualified" } as const;

export function AssessmentCard({ item }: { item: AssessmentItem }) {
  const { run, pending } = useRun();
  const [note, setNote] = useState(item.reviewer_note ?? "");
  const [error, setError] = useState<string>();

  const review = (status: "qualified" | "not_qualified" | "pending") => {
    setError(undefined);
    run(() => reviewAssessment(item.attempt_id, status, note), { onError: setError });
  };

  return (
    <GlassPanel as="article" className="flex flex-col gap-4" padding="md">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink">@{item.username}</span>
        <DomainTag domain={item.domain} />
        <Badge tone={statusTone[item.status]}>{statusLabel[item.status]}</Badge>
        <RelativeTime iso={item.created_at} className="ml-auto text-xs text-ink-subtle" />
      </div>

      <details className="group rounded-pebble bg-white/[0.04] open:bg-white/[0.06]">
        <summary className="cursor-pointer select-none rounded-pebble px-4 py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-accent">
          Read the {plural(item.prompts.length, "answer")}
        </summary>
        <ol className="flex flex-col gap-4 px-4 pb-4">
          {item.prompts.map((prompt, index) => (
            <li key={prompt}>
              <p className="text-sm font-semibold leading-snug text-ink">
                {index + 1}. {prompt}
              </p>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{item.answers[index]}</p>
            </li>
          ))}
        </ol>
      </details>

      <Textarea label="Note to the applicant (optional)" rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} hint="Shown to them on their assessments page and in their notification." />
      {error && (
        <Callout tone="danger" role="alert">
          {error}
        </Callout>
      )}
      <div className="flex flex-wrap gap-2">
        {item.status !== "qualified" && (
          <Button size="sm" disabled={pending} leadingIcon={<Check aria-hidden />} onClick={() => review("qualified")}>
            Qualify
          </Button>
        )}
        {item.status !== "not_qualified" && (
          <Button variant="danger" size="sm" disabled={pending} leadingIcon={<X aria-hidden />} onClick={() => review("not_qualified")}>
            Not qualified
          </Button>
        )}
        {item.status !== "pending" && (
          <Button variant="secondary" size="sm" disabled={pending} leadingIcon={<RotateCcw aria-hidden />} onClick={() => review("pending")}>
            Back to pending
          </Button>
        )}
        {item.status !== "pending" && item.reviewed_at && (
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-ink-subtle">
            <ShieldCheck aria-hidden className="size-3.5" /> Reviewed <RelativeTime iso={item.reviewed_at} />
          </span>
        )}
      </div>
    </GlassPanel>
  );
}
