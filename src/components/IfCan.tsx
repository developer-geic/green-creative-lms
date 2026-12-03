"use client";

import { usePermissions } from "@/hooks/usePermissions";

/** Renders its children only for people holding the permission. */
export function IfCan({ permission, children }: { permission: string; children: React.ReactNode }) {
  const { can } = usePermissions();
  return can(permission) ? <>{children}</> : null;
}
