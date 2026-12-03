"use client";

import { menuIcon } from "@/lib/menu-icons";
import { cn } from "@/lib/utils";
import type { LmsMenuItem } from "@/types/lms";

type Props = { menus: LmsMenuItem[]; codes: string[]; savedCodes: string[] };

/** The menu someone with this role gets, redrawn as permissions are ticked. */
export function MenuPreview({ menus, codes, savedCodes }: Props) {
  const opens = (m: LmsMenuItem, list: string[]) => !m.permission_code || list.includes(m.permission_code);
  const items = menus
    .filter((m) => m.is_active !== false && (opens(m, codes) || opens(m, savedCodes)))
    .sort(
      (a, b) =>
        Number(a.placement === "bottom") - Number(b.placement === "bottom") || a.sort_order - b.sort_order,
    );

  return (
    <aside className="border-t border-surface-high bg-surface-low p-4 lg:col-span-2 2xl:col-span-1 2xl:border-l 2xl:border-t-0">
      <h2 className="px-2 text-sm font-bold text-foreground">Người này sẽ thấy</h2>
      <p className="mt-1 px-2 text-xs leading-relaxed text-on-surface-variant">
        {codes.includes("classes.viewall")
          ? "Dữ liệu của tất cả các lớp."
          : "Chỉ dữ liệu các lớp được phân công."}
      </p>
      <ul aria-live="polite" className="mt-3 grid gap-0.5 sm:grid-cols-3 2xl:grid-cols-1">
        {items.map((m) => {
          const Icon = menuIcon(m.icon);
          const now = opens(m, codes);
          const before = opens(m, savedCodes);
          return (
            <li
              key={m.id}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors duration-200 motion-reduce:transition-none",
                now && !before && "bg-primary-soft font-semibold text-primary-dark",
                now && before && "font-medium text-foreground",
                !now && "text-on-surface-variant line-through opacity-70",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">{m.label}</span>
              {now !== before ? <span className="text-xs no-underline">{now ? "mới" : "mất"}</span> : null}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
