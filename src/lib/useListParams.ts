"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { rememberUrl } from "@/lib/navMemory";

type Params<T> = { [K in keyof T]: string };

function read<T extends Record<string, string>>(defaults: T, sp: URLSearchParams): Params<T> {
  const out = { ...defaults } as Record<string, string>;
  for (const key of Object.keys(defaults)) out[key] = sp.get(key) ?? defaults[key];
  return out as Params<T>;
}

/** List filters, sort, tab and page, kept in the URL query string */
export function useListParams<T extends Record<string, string>>(defaults: T) {
  // Defaults are a literal per page; keep the first value
  const [initial] = useState(defaults);
  const search = useSearchParams().toString();
  const params = useMemo(() => read(initial, new URLSearchParams(search)), [initial, search]);

  const write = useCallback(
    (change: (current: Params<T>) => Params<T>) => {
      const sp = new URLSearchParams(window.location.search);
      const next = change(read(initial, sp));
      for (const key of Object.keys(initial)) {
        if (next[key] === initial[key] || next[key] === "") sp.delete(key);
        else sp.set(key, next[key]);
      }
      const qs = sp.toString();
      const url = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
      // null, not Next's own state object: with that one the router ignores the change
      window.history.replaceState(null, "", url);
      rememberUrl(window.location.pathname, url);
    },
    [initial],
  );

  /** Any change other than `page` goes back to page 1 */
  const set = useCallback(
    (patch: Partial<Params<T>>) =>
      write((current) => ({
        ...current,
        ...("page" in initial && !("page" in patch) ? { page: initial.page } : {}),
        ...patch,
      })),
    [initial, write],
  );

  const reset = useCallback(
    () => write((current) => ({ ...initial, ...("sort" in initial ? { sort: current.sort } : {}) })),
    [initial, write],
  );

  const activeCount = (Object.keys(initial) as (keyof T)[]).filter(
    (k) => k !== "page" && k !== "sort" && params[k] !== initial[k],
  ).length;

  return { params, set, reset, activeCount };
}

/** API query params, without defaults like "all" and empty strings */
export function toQuery(params: Record<string, string>, skip: string[] = ["all", ""]) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => !skip.includes(v)));
}
