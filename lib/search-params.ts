export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export type Params<T extends Record<string, string>> = Promise<T>;

export const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export function pageNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(first(value) ?? "1", 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 500 ? parsed : 1;
}

export const PAGE_SIZE = 10;
