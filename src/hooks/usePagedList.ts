"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { pageForUrl, readPage, type PageMeta, type PageState } from "@/lib/pagination";
import { buildQuery } from "@/lib/utils";

type Filters = Record<string, unknown>;
type Response<T, M> = { data?: T[]; meta?: M };

/**
 * A server-paged list whose filters and page live in the address bar.
 *
 * `load(filters)` starts over on page one, `goTo(page)` keeps the filters, and
 * `reload()` refreshes what is on screen, e.g. after a save.
 */
export function usePagedList<T, M extends PageMeta = PageMeta>(
  path: string,
  request: (query: string) => Promise<Response<T, M>>,
) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<T[]>([]);
  const [meta, setMeta] = useState<M | null>(null);
  const [paging, setPaging] = useState<PageState>(() => readPage(searchParams));
  const [loading, setLoading] = useState(true);
  const topRef = useRef<HTMLDivElement>(null);
  const current = useRef<{ filters: Filters; paging: PageState }>({ filters: {}, paging });
  const newest = useRef(0);
  const requestRef = useRef(request);
  requestRef.current = request;

  const run = useCallback(
    async (filters: Filters, next: PageState, silent = false): Promise<Response<T, M> | null> => {
      // Answers can arrive out of order; only the newest request may fill the list.
      const id = ++newest.current;
      current.current = { filters, paging: next };
      setPaging(next);
      if (!silent) {
        setLoading(true);
        router.replace(`${path}${buildQuery({ ...filters, ...pageForUrl(next) })}`, { scroll: false });
      }
      try {
        const res = await requestRef.current(buildQuery({ ...filters, ...next }));
        if (id !== newest.current) return null;
        const last = res.meta?.last_page ?? 1;
        // The page emptied out, for example after deleting its only row.
        if (next.page > last) return await run(filters, { ...next, page: last });
        setItems(res.data ?? []);
        setMeta(res.meta ?? null);
        setLoading(false);
        return res;
      } catch (e: unknown) {
        if (id !== newest.current) return null;
        setLoading(false);
        if (!silent) toast.error(e instanceof Error ? e.message : "Không tải được danh sách");
        return null;
      }
    },
    [path, router],
  );

  const load = useCallback(
    (filters: Filters, at?: PageState) => run(filters, at ?? { ...current.current.paging, page: 1 }),
    [run],
  );
  const reload = useCallback(
    (options?: { silent?: boolean }) => run(current.current.filters, current.current.paging, options?.silent),
    [run],
  );
  const goTo = useCallback(
    (next: PageState) => {
      topRef.current?.scrollIntoView({ block: "start" });
      return run(current.current.filters, next);
    },
    [run],
  );

  return { items, meta, total: meta?.total ?? 0, paging, loading, load, reload, goTo, topRef };
}
