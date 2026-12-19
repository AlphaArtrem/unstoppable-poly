"use client";

import { useEffect, useState } from "react";

export type Fetched<T> = { data: T | null; error: string | null; loading: boolean };

/** GET a JSON route once per `url` (null = idle). Stale responses are dropped on url change. */
export function useFetchJson<T>(url: string | null): Fetched<T> {
  const [state, setState] = useState<{ url: string | null; data: T | null; error: string | null }>({ url: null, data: null, error: null });
  useEffect(() => {
    if (!url) return;
    let live = true;
    fetch(url, { cache: "no-store" })
      .then(async (res) => {
        const body: unknown = await res.json().catch(() => null);
        if (!res.ok) throw new Error((body as { error?: { message?: string } } | null)?.error?.message ?? `Request failed (${res.status})`);
        return body as T;
      })
      .then(
        (data) => live && setState({ url, data, error: null }),
        (e: unknown) => live && setState({ url, data: null, error: e instanceof Error ? e.message : "Request failed" }),
      );
    return () => {
      live = false;
    };
  }, [url]);
  const ready = url !== null && state.url === url;
  return { data: ready ? state.data : null, error: ready ? state.error : null, loading: url !== null && !ready };
}
