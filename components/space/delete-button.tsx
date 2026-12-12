"use client";

import { Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Dialog } from "@/components/dialog";
import { useRun } from "@/components/space/use-run";
import type { ActionResult } from "@/lib/action-types";

/** A destructive button that always asks first. `onDeleted` runs after the action succeeds (e.g. navigate away). */
export function DeleteButton({
  label,
  title,
  description,
  confirmLabel = "Delete",
  action,
  onDeleted,
  size = "sm",
  icon = true,
}: {
  label: string;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  action: () => Promise<ActionResult>;
  onDeleted?: () => void;
  size?: "sm" | "md";
  icon?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const { run, pending } = useRun();

  return (
    <>
      <Button variant="ghost" size={size} className="text-coral hover:text-coral" leadingIcon={icon ? <Trash2 aria-hidden /> : undefined} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog
        open={open}
        onClose={() => !pending && setOpen(false)}
        title={title}
        description={description}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Keep it
            </Button>
            <Button
              variant="danger"
              loading={pending}
              loadingText="Deleting…"
              onClick={() => {
                setError(undefined);
                run(action, {
                  onSuccess: () => {
                    setOpen(false);
                    onDeleted?.();
                  },
                  onError: setError,
                });
              }}
            >
              {confirmLabel}
            </Button>
          </>
        }
      >
        {error && (
          <Callout tone="danger" role="alert">
            {error}
          </Callout>
        )}
      </Dialog>
    </>
  );
}
