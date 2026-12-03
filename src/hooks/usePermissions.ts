"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { lmsApi } from "@/lib/api";
import type { LmsMenuItem, LmsUser, PermissionInfo } from "@/types/lms";

type Me = {
  user: LmsUser | null;
  permissions: string[];
  menus: LmsMenuItem[];
  catalog: PermissionInfo[];
  /** The answer arrived, even if it was an error. */
  ready: boolean;
  /** The permissions below are real, not the empty start. */
  loaded: boolean;
};

const EMPTY: Me = {
  user: null,
  permissions: [],
  menus: [],
  catalog: [],
  ready: false,
  loaded: false,
};

let state: Me = EMPTY;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: Me) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Reloads the signed-in user's permissions for every component at once. */
export function refreshMe(): Promise<void> {
  inflight ??= lmsApi
    .me()
    .then((res) => {
      const data = res.data || {};
      set({
        user: data.user || null,
        permissions: data.permissions || [],
        menus: data.menus || [],
        catalog: data.permission_catalog || [],
        ready: true,
        loaded: true,
      });
    })
    .catch(() => set({ ...state, ready: true }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function clearMe() {
  set(EMPTY);
}

export function usePermissions() {
  const me = useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );

  useEffect(() => {
    if (!state.ready) void refreshMe();
  }, []);

  const can = useCallback((code: string) => me.permissions.includes(code), [me.permissions]);

  return { ...me, can };
}
