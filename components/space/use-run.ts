"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useToast } from "@/components/toast";
import type { ActionResult } from "@/lib/action-types";

type RunOptions<T> = {
  /** Toast text on success. Defaults to the action's own message; pass `false` for none. */
  success?: string | false;
  onSuccess?: (result: Extract<ActionResult<T>, { ok: true }>) => void;
  /** Handle the error yourself (e.g. inline). Otherwise it is shown as a toast. */
  onError?: (error: string, field?: string) => void;
};

/** Runs a server action from an event handler with a pending flag, toasts and error handling. */
export function useRun() {
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  function run<T>(action: () => Promise<ActionResult<T>>, options: RunOptions<T> = {}) {
    startTransition(async () => {
      let result: ActionResult<T>;
      try {
        result = await action();
      } catch {
        const message = "Check your connection and try again.";
        if (options.onError) options.onError(message);
        else toast({ title: "That didn’t go through", description: message, tone: "error" });
        return;
      }
      if (result.ok) {
        const message = options.success === false ? undefined : (options.success ?? result.message);
        if (message) toast({ title: message, tone: "success" });
        options.onSuccess?.(result);
      } else if (options.onError) {
        options.onError(result.error, result.field);
      } else {
        toast({ title: "That didn’t go through", description: result.error, tone: "error" });
      }
    });
  }

  return { run, pending, router };
}
