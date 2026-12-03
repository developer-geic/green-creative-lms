"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { MenuPanel } from "@/components/rbac/MenuPanel";
import { RolesPanel } from "@/components/rbac/RolesPanel";
import { lmsApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { LmsMenuItem, LmsRbacPermission, LmsRbacRole } from "@/types/lms";

const TABS = [
  { id: "roles", label: "Vai trò" },
  { id: "menus", label: "Menu" },
] as const;

type Data = { permissions: LmsRbacPermission[]; roles: LmsRbacRole[]; menus: LmsMenuItem[] };

export default function RbacPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("roles");
  const [data, setData] = useState<Data | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, r, m] = await Promise.all([
        lmsApi.rbacPermissions(),
        lmsApi.rbacRoles(),
        lmsApi.rbacMenus(),
      ]);
      setData({ permissions: p.data || [], roles: r.data || [], menus: m.data || [] });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Không tải được vai trò");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Vai trò và quyền</h1>
          <p className="mt-1 max-w-[65ch] text-sm text-on-surface-variant">
            Mỗi người dùng giữ một vai trò. Vai trò quyết định họ mở được trang nào và làm được gì.
          </p>
        </div>
        <div role="tablist" aria-label="Phần cấu hình" className="flex gap-1 self-start rounded-lg bg-surface-high p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary",
                tab === t.id ? "bg-surface text-primary-dark" : "text-on-surface-variant hover:text-foreground",
              )}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <div className="h-96 animate-pulse rounded-xl bg-surface-low" aria-busy />
      ) : tab === "roles" ? (
        <RolesPanel {...data} onChanged={load} />
      ) : (
        <MenuPanel menus={data.menus} permissions={data.permissions} onChanged={load} />
      )}
    </div>
  );
}
