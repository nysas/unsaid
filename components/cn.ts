/** Joins class names, skipping falsy values. It does not merge conflicting utilities, so avoid passing overrides for the same property. */
export function cn(...classes: unknown[]) {
  return classes.filter((value): value is string => typeof value === "string" && value.length > 0).join(" ");
}
