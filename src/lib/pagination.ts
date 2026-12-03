export const PAGE_SIZES = [10, 20, 50, 100];
export const DEFAULT_PAGE_SIZE = 20;

export type PageState = { page: number; limit: number };

export type PageMeta = { current_page: number; last_page: number; per_page: number; total: number };

/** Reads ?page and ?limit, ignoring anything that is not a valid choice. */
export function readPage(params: { get(name: string): string | null }): PageState {
  const page = Number(params.get("page"));
  const limit = Number(params.get("limit"));
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZES.includes(limit) ? limit : DEFAULT_PAGE_SIZE,
  };
}

/** The same state for the address bar, without the defaults. */
export function pageForUrl({ page, limit }: PageState) {
  return {
    page: page > 1 ? page : undefined,
    limit: limit !== DEFAULT_PAGE_SIZE ? limit : undefined,
  };
}

/** At most seven slots: both ends, the current page and its neighbours. */
export function pageNumbers(current: number, last: number): Array<number | "gap"> {
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (last <= 7) return range(1, last);
  if (current <= 4) return [...range(1, 5), "gap", last];
  if (current >= last - 3) return [1, "gap", ...range(last - 4, last)];
  return [1, "gap", current - 1, current, current + 1, "gap", last];
}

export function pageRange(page: number, limit: number, total: number) {
  return { from: total ? (page - 1) * limit + 1 : 0, to: Math.min(page * limit, total) };
}

/** Pages a list that is already loaded, moving back when the page no longer exists. */
export function slicePage<T>(items: T[], state: PageState) {
  const last = Math.max(1, Math.ceil(items.length / state.limit));
  const page = Math.min(state.page, last);
  return { rows: items.slice((page - 1) * state.limit, page * state.limit), page, last };
}
