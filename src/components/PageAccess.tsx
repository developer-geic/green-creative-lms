"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ForbiddenDialog, ForbiddenPage } from "@/components/ForbiddenNotice";
import { usePermissions } from "@/hooks/usePermissions";
import { subscribeForbidden, type ForbiddenInfo } from "@/lib/auth-events";
import { pagePermission } from "@/lib/page-permissions";

/** Shows the page, or says exactly what is missing to open it or to finish an action. */
export function PageAccess({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { can, catalog, ready, loaded } = usePermissions();
  const [blocked, setBlocked] = useState<{ pathname: string; info: ForbiddenInfo } | null>(null);
  const [refused, setRefused] = useState<ForbiddenInfo | null>(null);
  const closeDialog = useCallback(() => setRefused(null), []);

  useEffect(
    () =>
      subscribeForbidden((info) => {
        if (info.kind === "action") setRefused(info);
        else setBlocked({ pathname: window.location.pathname, info });
      }),
    [],
  );

  const needed = pagePermission(pathname);
  if (needed && !ready) {
    return <div className="h-64 w-full animate-pulse rounded-xl bg-surface-low" aria-busy />;
  }
  if (needed && loaded && !can(needed)) {
    const missing = catalog.filter((p) => p.code === needed);
    return <ForbiddenPage info={{ message: "", reason: "missing_permission", missing }} />;
  }
  if (blocked?.pathname === pathname) {
    return <ForbiddenPage info={blocked.info} />;
  }

  return (
    <>
      {children}
      {refused ? <ForbiddenDialog info={refused} onClose={closeDialog} /> : null}
    </>
  );
}
