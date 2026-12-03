"use client";

import { useMemo } from "react";
import { groupPermissions } from "@/lib/role-permissions";
import { cn } from "@/lib/utils";
import type { LmsRbacPermission } from "@/types/lms";

type Props = {
  permissions: LmsRbacPermission[];
  selected: string[];
  /** The whole role is read-only. */
  locked: boolean;
  /** Whether the person editing holds a permission, and so may hand it out. */
  canGrant: (code: string) => boolean;
  onToggle: (code: string) => void;
};

export function PermissionTable({ permissions, selected, locked, canGrant, onToggle }: Props) {
  const groups = useMemo(() => groupPermissions(permissions), [permissions]);

  return (
    <div className="divide-y divide-surface-high border-y border-surface-high">
      {groups.map(([group, items]) => (
        <fieldset key={group} className="grid gap-x-4 py-3 md:grid-cols-[8rem_minmax(0,1fr)]">
          <legend className="sr-only">{group}</legend>
          <div aria-hidden className="px-2 py-1.5 text-sm font-bold text-foreground">
            {group}
          </div>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {items.map((p) => {
              const checked = selected.includes(p.code);
              const notYours = !locked && !canGrant(p.code);
              return (
                <label
                  key={p.code}
                  className={cn(
                    "flex items-start gap-3 rounded-lg px-2 py-1.5",
                    locked || notYours ? "cursor-default" : "cursor-pointer hover:bg-surface-low",
                  )}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    checked={checked}
                    disabled={locked || notYours}
                    onChange={() => onToggle(p.code)}
                  />
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block text-sm",
                        checked ? "font-semibold text-foreground" : "font-medium text-on-surface-variant",
                      )}
                    >
                      {p.name}
                    </span>
                    <span className="block text-xs leading-relaxed text-on-surface-variant">
                      {notYours ? "Bạn chưa có quyền này nên không cấp được." : p.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
