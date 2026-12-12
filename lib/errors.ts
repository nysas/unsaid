/**
 * Maps PostgREST / Postgres errors (see supabase/CONTRACT.md "Errors") to copy a person can act on.
 * The database reports its own rules as SQLSTATE P0001 with the code as the message.
 */
export type DbError = { code?: string | null; message?: string | null } | null | undefined;

export type ErrorContext = "question" | "perspective" | "feedback" | "report" | "assessment" | "profile" | "moderation" | "generic";

const byMessage: Record<string, string> = {
  PII_DETECTED:
    "This looks like it contains contact details — an email, phone number or social handle. Please remove them so everyone stays anonymous.",
  SELF_REPLY: "You can’t reply to your own question.",
  ASSESSMENT_REQUIRED: "Take the short assessment for this topic first, then you can share perspectives here.",
  NOT_QUALIFIED: "Your last assessment in this topic wasn’t approved. Retake it to reopen replies here.",
  TRUST_REQUIRED: "This person asked for someone with strong community feedback. Qualify in this topic or collect a few helpful marks first.",
  ITEM_UNAVAILABLE: "That’s no longer available — it may have been removed or already deleted.",
  FEEDBACK_FORBIDDEN: "You can’t leave that kind of feedback on this reply.",
  INVALID_ANSWERS: "Each answer needs between 10 and 2,000 characters.",
  ALREADY_ASSESSED: "You’ve already submitted this assessment. It’s waiting for review.",
  ADMIN_REQUIRED: "Only admins can do that.",
  INVALID_MODERATION: "That moderation action isn’t valid for this item.",
  INVALID_REVIEW: "That review isn’t valid.",
  AUTH_REQUIRED: "Your session has ended. Please log in again.",
  INVALID_TAGS: "Pick up to four different tags.",
};

const rateLimits: Record<string, string> = {
  question: "You’ve reached the limit of 5 questions an hour. Take a breath and try again a little later.",
  perspective: "You’ve reached the limit of 20 replies an hour. Take a break and come back soon.",
  report: "You’ve sent a lot of reports in the last hour. Thank you — please try again a little later.",
};

const duplicates: Partial<Record<ErrorContext, string>> = {
  profile: "That username is taken. Try another one.",
  perspective: "You’ve already replied to this question.",
  feedback: "You’ve already responded to this reply.",
  report: "You’ve already reported this.",
};

export function friendlyError(error: DbError, context: ErrorContext = "generic", fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  const message = error.message ?? "";
  if (message === "RATE_LIMITED") return rateLimits[context] ?? "You’re going a little fast. Please try again in a while.";
  for (const [code, copy] of Object.entries(byMessage)) {
    if (message.includes(code)) return copy;
  }
  switch (error.code) {
    case "23505":
      return duplicates[context] ?? "That’s already been done.";
    case "23514":
      return "Something is too short, too long or not an allowed choice. Check the fields and try again.";
    case "23502":
      return "A required field is missing.";
    case "22P02":
      return "That doesn’t look right. Refresh the page and try again.";
    case "42501":
      return "You don’t have permission to do that.";
    case "PGRST301":
    case "PGRST303":
      return "Your session has ended. Please log in again.";
    default:
      return fallback;
  }
}

/** Codes that mean the post itself was rejected for content, so the draft should be kept and edited. */
export const isContentError = (error: DbError) => !!error?.message?.includes("PII_DETECTED");
