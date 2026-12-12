"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Dialog } from "@/components/dialog";
import { ChoiceCards } from "@/components/space/choice-cards";
import { useRun } from "@/components/space/use-run";
import { reportItem } from "@/lib/actions/feedback";
import { reportReasons } from "@/lib/content";

/** "Report" button plus the dialog that asks why. Three unresolved reports hide an item until a moderator looks. */
export function ReportButton({ kind, id, label = "Report" }: { kind: "question" | "perspective"; id: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const { run, pending } = useRun();

  function close() {
    setOpen(false);
    setError(undefined);
  }

  return (
    <>
      <Button variant="ghost" size="sm" leadingIcon={<Flag aria-hidden />} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={kind === "question" ? "Report this question" : "Report this perspective"}
        description="Reports are anonymous. A moderator reviews them, and the author is never told who reported."
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button
              loading={pending}
              loadingText="Sending…"
              onClick={() => {
                if (!reason) return setError("Choose the reason that fits best.");
                run(() => reportItem({ kind, id, reason }), {
                  onSuccess: () => {
                    setReason("");
                    close();
                  },
                  onError: setError,
                });
              }}
            >
              Send report
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <ChoiceCards
            legend="What’s wrong?"
            name={`report-reason-${id}`}
            value={reason}
            onChange={(value) => {
              setReason(value);
              setError(undefined);
            }}
            choices={reportReasons.map((value) => ({ value, label: value }))}
            columns={1}
            compact
          />
          {reason === "Someone may be in danger" && (
            <Callout tone="danger" title="If someone is in immediate danger">
              Call 112 now. Tele-MANAS (14416) offers free, 24/7 support. A report here is reviewed by people, but not instantly.
            </Callout>
          )}
          {error && (
            <Callout tone="danger" role="alert">
              {error}
            </Callout>
          )}
        </div>
      </Dialog>
    </>
  );
}
