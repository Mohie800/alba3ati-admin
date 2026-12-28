"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// Loaded data kept in memory, so going back shows it at once. Cleared on logout.
const store = new Map<string, unknown>();
const latestRequest = new Map<string, number>();
const listeners = new Set<() => void>();
let requests = 0;

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const getCached = <T>(key: string) => store.get(key) as T | undefined;

export function setCached<T>(key: string, value: T | ((old: T | undefined) => T | undefined)) {
  const next = typeof value === "function" ? (value as (old: T | undefined) => T | undefined)(getCached<T>(key)) : value;
  if (next === undefined) return;
  store.set(key, next);
  listeners.forEach((fn) => fn());
}

/** The saved value for `key`, kept up to date */
export const useStored = <T>(key: string) =>
  useSyncExternalStore(
    subscribe,
    () => getCached<T>(key),
    () => undefined,
  );

export function clearCache() {
  store.clear();
  latestRequest.clear();
  listeners.forEach((fn) => fn());
}

/** Runs fn every `ms` while the page is visible, and when it becomes visible again */
export function usePoll(fn: () => void, ms?: number) {
  const saved = useRef(fn);
  useEffect(() => {
    saved.current = fn;
  });
  useEffect(() => {
    if (!ms) return;
    const tick = () => document.visibilityState === "visible" && saved.current();
    const timer = setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ms]);
}

/**
 * Saved data for `key` at once, then a quiet refresh.
 * `load` receives the saved value, so it can merge instead of replace.
 */
export function useCached<T>(
  key: string | null,
  load: (old: T | undefined) => Promise<T>,
  { every, keep = false }: { every?: number; /** Show the previous key's data until the new one loads */ keep?: boolean } = {},
) {
  const own = useSyncExternalStore(
    subscribe,
    () => (key ? getCached<T>(key) : undefined),
    () => undefined,
  );
  const [previous, setPrevious] = useState(own);
  if (own !== undefined && own !== previous) setPrevious(own);
  const data = own ?? (keep ? previous : undefined);
  const [failed, setFailed] = useState<string | null>(null);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });

  const refresh = useCallback(async () => {
    if (!key) return;
    const id = ++requests;
    latestRequest.set(key, id);
    try {
      const next = await loader.current(getCached<T>(key));
      if (latestRequest.get(key) !== id) return;
      setCached(key, next);
      setFailed((f) => (f === key ? null : f));
    } catch {
      if (latestRequest.get(key) === id) setFailed(key);
    }
  }, [key]);

  useEffect(() => {
    refresh();
  }, [refresh]);
  usePoll(refresh, key ? every : undefined);

  const error = failed === key && key !== null;
  return { data, error, loading: !!key && data === undefined && !error, refresh };
}
