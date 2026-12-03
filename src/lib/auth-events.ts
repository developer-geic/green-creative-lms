import type { PermissionInfo } from "@/types/lms";

export type ForbiddenInfo = {
  message: string;
  /** Why the server refused: "missing_permission", "class_locked"… */
  reason: string;
  missing: PermissionInfo[];
  /** "view": a page could not load. "action": a save or delete was refused. */
  kind: "view" | "action";
};

let unauthorizedListener: (() => void) | null = null;
let forbiddenListener: ((info: ForbiddenInfo) => void) | null = null;
let unauthorizedInFlight = false;

/** Register the single AuthGuard handler for 401 / dead session. */
export function subscribeUnauthorized(listener: () => void): () => void {
  unauthorizedListener = listener;
  return () => {
    if (unauthorizedListener === listener) unauthorizedListener = null;
  };
}

/** Register the single handler that explains an API 403 to the user. */
export function subscribeForbidden(listener: (info: ForbiddenInfo) => void): () => void {
  forbiddenListener = listener;
  return () => {
    if (forbiddenListener === listener) forbiddenListener = null;
  };
}

/** Fire once until the next successful subscribe cycle / reset. */
export function notifyUnauthorized(): void {
  if (typeof window === "undefined") return;
  if (unauthorizedInFlight) return;
  unauthorizedInFlight = true;
  try {
    unauthorizedListener?.();
  } finally {
    // Allow a later session recovery (e.g. re-login) to notify again
    queueMicrotask(() => {
      unauthorizedInFlight = false;
    });
  }
}

export function notifyForbidden(info: ForbiddenInfo): void {
  if (typeof window === "undefined") return;
  forbiddenListener?.(info);
}
