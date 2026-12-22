"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiErrorBody } from "@/components/dashboard/types";
import { useWallet } from "@/components/wallet/useWallet";
import { isTerminalFailure, WALLET_MODE_FAILURE } from "./pollPolicy";
import type { AutomationControl, AutomationStateDTO, NewRule, RuleDTO } from "@/lib/phase8-types";

export type Failure = { code: string; message: string; status?: number };
export type CallResult<T> = { ok: true; data: T } | { ok: false; failure: Failure };

async function call<T>(url: string, init?: RequestInit): Promise<CallResult<T>> {
  try {
    const res = await fetch(url, { cache: "no-store", ...init });
    const body: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const err = (body as ApiErrorBody | null)?.error;
      return { ok: false, failure: { code: err?.code ?? "HTTP_ERROR", message: err?.message ?? `HTTP ${res.status}`, status: res.status } };
    }
    return { ok: true, data: body as T };
  } catch (err) {
    console.error("automation request failed", err instanceof Error ? err.name : "unknown");
    return { ok: false, failure: { code: "NETWORK", message: "Request failed" } };
  }
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const createRule = (rule: NewRule) => call<RuleDTO>("/api/automation/rules", json("POST", rule));
export const cancelRule = (id: string) => call<RuleDTO>(`/api/automation/rules/${encodeURIComponent(id)}`, json("DELETE"));
export const controlAutomation = (action: AutomationControl["action"]) =>
  call<AutomationStateDTO>("/api/automation/control", json("POST", { action } satisfies AutomationControl));

/**
 * Polls GET /api/automation every `intervalMs` while the tab is visible. `refresh` forces a fetch;
 * `setData` lets callers apply a mutation response immediately. No request is made in wallet mode
 * (the engine needs a server-held key), and polling stops for good after a 403 (disabled / needs key).
 */
export function useAutomationState(intervalMs: number) {
  const [data, setData] = useState<AutomationStateDTO | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [loading, setLoading] = useState(true);
  const { mode } = useWallet();
  const enabled = mode !== "wallet";
  // Set once the server answered 403: the engine will not appear without a config change, so stop asking.
  const halted = useRef(false);

  const refresh = useCallback(async () => {
    const res = await call<AutomationStateDTO>("/api/automation");
    if (res.ok) {
      halted.current = false;
      setData(res.data);
      setFailure(null);
    } else {
      halted.current = isTerminalFailure(res.failure);
      setFailure(res.failure);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    halted.current = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    const stop = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    const start = () => {
      stop();
      if (halted.current) return;
      const tick = async () => {
        await refresh();
        if (halted.current) stop();
      };
      void tick();
      timer = setInterval(() => void tick(), intervalMs);
    };
    const onVisibility = () => (document.visibilityState === "visible" ? start() : stop());
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, intervalMs, refresh]);

  return { data, failure: enabled ? failure : WALLET_MODE_FAILURE, loading: loading && enabled, refresh, setData };
}
