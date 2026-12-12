/** Shape returned by every server action that a client component calls directly. */
export type ActionResult<T = undefined> = { ok: true; message?: string; data?: T } | { ok: false; error: string; field?: string };

export const ok = <T = undefined>(data?: T, message?: string): ActionResult<T> => ({ ok: true, data, message });
export const fail = (error: string, field?: string): { ok: false; error: string; field?: string } => ({ ok: false, error, field });

export const SESSION_ENDED = "Your session has ended. Please log in again.";

/** State shape for forms driven by `useActionState`. */
export type FormResult = { error?: string; field?: string; notice?: string };
