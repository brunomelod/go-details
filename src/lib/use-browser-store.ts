"use client";

import { useCallback, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** False during server render and hydration, true once running in the browser. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * Subscribes to a value kept in browser storage.
 *
 * `read` must return a primitive (usually the raw stored string) so React can
 * compare snapshots cheaply. The component re-renders when any of `events`
 * fires on window, when another tab changes storage, and, if `pollMs` is set,
 * on that interval.
 */
export function useBrowserSnapshot<T extends string | boolean | null>(
  read: () => T,
  serverValue: T,
  events: string[] = [],
  pollMs?: number,
): T {
  const eventKey = events.join("|");
  // Stable subscribe, so React doesn't resubscribe (and restart polling) on every render.
  const subscribe = useCallback(
    (onChange: () => void) => {
      const all = ["storage", ...(eventKey ? eventKey.split("|") : [])];
      all.forEach((e) => window.addEventListener(e, onChange));
      const timer = pollMs ? window.setInterval(onChange, pollMs) : undefined;
      return () => {
        all.forEach((e) => window.removeEventListener(e, onChange));
        if (timer) window.clearInterval(timer);
      };
    },
    [eventKey, pollMs],
  );
  return useSyncExternalStore(subscribe, read, () => serverValue);
}
