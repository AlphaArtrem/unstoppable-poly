"use client";

import { useSyncExternalStore } from "react";

/** Same breakpoint as the `max-width: 900px` media queries in the CSS modules; keep them in sync. */
export const PHONE_QUERY = "(max-width: 900px)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** True in the touch layout (bottom tab bar, sheets). False on the server, so the first render matches it. */
export function usePhone(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(PHONE_QUERY).matches, () => false);
}
