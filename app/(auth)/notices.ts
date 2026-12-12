/** Maps ?message= values to friendly notices for the auth pages. */
export const authNotices = {
  "password-updated": { tone: "success", text: "Your password has been updated. Log in with your new password." },
  expired: { tone: "warning", text: "That link has expired or was already used. Log in, or request a new link." },
  "reset-expired": { tone: "warning", text: "That reset link has expired or was already used. Request a new one below." },
  "signed-out": { tone: "info", text: "You’ve been signed out. See you soon." },
  "account-deleted": { tone: "success", text: "Your account and everything in it has been deleted. Take care of yourself." },
  "login-required": { tone: "info", text: "Log in to continue to your space." },
} as const;

export type AuthNotice = (typeof authNotices)[keyof typeof authNotices];

export function noticeFor(message: string | string[] | undefined, map: Partial<Record<string, AuthNotice>> = authNotices) {
  return typeof message === "string" ? map[message] : undefined;
}

/** Same-origin relative path or undefined; mirrors the server-side check in lib/auth-actions. */
export function nextParam(value: string | string[] | undefined) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return undefined;
  return value;
}

export type AuthSearchParams = Promise<Record<string, string | string[] | undefined>>;
