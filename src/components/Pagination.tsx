"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { PAGE_SIZES, pageNumbers, pageRange, type PageState } from "@/lib/pagination";
import { cn } from "@/lib/utils";

type Props = {
  page: number;
  limit: number;
  total: number;
  /** What is being counted, e.g. "lớp". */
  unit: string;
  onChange: (next: PageState) => void;
  className?: string;
};

const BUTTON =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-35";

export function Pagination({ page, limit, total, unit, onChange, className }: Props) {
  const last = Math.max(1, Math.ceil(total / limit));
  const { from, to } = pageRange(page, limit, total);
  // One page at the smallest size: there is nothing to turn or resize.
  if (total <= PAGE_SIZES[0]) return null;

  const go = (next: number) => onChange({ page: next, limit });

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-on-surface-variant">
        <span aria-live="polite">
          <b className="font-semibold tabular-nums text-foreground">
            {from}–{to}
          </b>{" "}
          trong <b className="font-semibold tabular-nums text-foreground">{total}</b> {unit}
        </span>
        <label className="flex items-center gap-2">
          Mỗi trang
          <select
            className="input !h-8 !w-auto !py-0 text-xs font-semibold"
            value={limit}
            onChange={(e) => onChange({ page: 1, limit: Number(e.target.value) })}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      {last > 1 ? (
        <nav aria-label={`Trang danh sách ${unit}`} className="flex items-center gap-1">
          <button
            type="button"
            className={cn(BUTTON, "hover:bg-surface-high")}
            aria-label="Trang trước"
            disabled={page <= 1}
            onClick={() => go(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <span className="px-2 text-sm font-semibold tabular-nums sm:hidden">
            Trang {page}/{last}
          </span>
          {pageNumbers(page, last).map((n, i) =>
            n === "gap" ? (
              <span key={`gap-${i}`} aria-hidden className="hidden px-1 text-on-surface-variant sm:inline">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                aria-label={`Trang ${n}`}
                aria-current={n === page ? "page" : undefined}
                className={cn(BUTTON, "hidden sm:inline-flex", n === page ? "bg-primary text-white" : "hover:bg-surface-high")}
                onClick={() => n !== page && go(n)}
              >
                {n}
              </button>
            ),
          )}
          <button
            type="button"
            className={cn(BUTTON, "hover:bg-surface-high")}
            aria-label="Trang sau"
            disabled={page >= last}
            onClick={() => go(page + 1)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </nav>
      ) : null}
    </div>
  );
}
