"use client";

import { useCallback, useMemo, useState } from "react";
import api from "@/lib/api";
import { setCached, useCached } from "@/lib/cache";

export const PAGE_SIZE = 20;

interface Entry<T> {
  rows: T[];
  total: number;
  pages: number;
  raw: unknown;
  /** Newer result whose extra rows would push the visible ones down */
  waiting?: { rows: T[]; count: number };
}

/** Updates the visible rows in place; rows that would move them wait behind a button */
export function mergeRows<T extends { _id: string }>(old: T[], next: T[]) {
  const nextById = new Map(next.map((r) => [r._id, r]));
  const known = new Set(old.map((r) => r._id));
  const lastKept = next.findLastIndex((r) => known.has(r._id));
  if (lastKept < 0) return { rows: next };
  const above = next.filter((r, i) => i < lastKept && !known.has(r._id));
  const below = next.slice(lastKept + 1);
  const lastOldKept = old.findLastIndex((r) => nextById.has(r._id));
  let pushedOut = above.length;
  const rows = old.flatMap((r, i) => {
    const fresh = nextById.get(r._id);
    if (fresh) return [fresh];
    // Pushed to the next page by new rows, not gone
    return i > lastOldKept && pushedOut-- > 0 ? [r] : [];
  });
  rows.push(...below);
  return above.length ? { rows, waiting: { rows: next, count: above.length } } : { rows };
}

/** Days start at midnight on this device, the same clock the list shows */
function localDays(query: Record<string, string>) {
  const out = { ...query };
  for (const k of ["from", "to"]) {
    const start = new Date(`${out[k]}T00:00:00`);
    if (out[k] && !isNaN(start.getTime())) out[k] = start.toISOString();
  }
  return out;
}

/** One page of a list endpoint. Saved rows show at once, then refresh in place. */
export function useList<T extends { _id: string }>(
  path: string,
  rowsKey: string,
  query: Record<string, string>,
  { limit = PAGE_SIZE, every }: { limit?: number; every?: number } = {},
) {
  const qs = new URLSearchParams({ ...localDays(query), limit: String(limit) }).toString();
  const key = `list:${path}?${qs}`;
  const { data, error, refresh } = useCached<Entry<T>>(
    key,
    async (old) => {
      const res = await api.get(`${path}?${qs}`);
      const d = res.data.data;
      const rows = d[rowsKey] as T[];
      return {
        total: d.total ?? d.pagination?.total ?? rows.length,
        pages: Math.max(1, d.pages ?? d.pagination?.totalPages ?? 1),
        raw: d,
        ...(old ? mergeRows(old.rows, rows) : { rows }),
      };
    },
    { every },
  );

  // While another filter loads, the previous rows stay on screen
  const [shown, setShown] = useState(data);
  if (data && data !== shown) setShown(data);
  const entry = data ?? shown;

  const showWaiting = useCallback(
    () => setCached<Entry<T>>(key, (e) => e?.waiting && { ...e, rows: e.waiting.rows, waiting: undefined }),
    [key],
  );

  return useMemo(
    () => ({
      rows: entry?.rows ?? [],
      total: entry?.total ?? 0,
      pages: entry?.pages ?? 1,
      page: Number(query.page ?? 1),
      limit,
      raw: entry?.raw,
      /** Nothing to show yet */
      loading: !entry && !error,
      /** Showing the previous rows while the new filter loads */
      switching: !data && !!entry && !error,
      error: error && !data,
      waiting: data?.waiting?.count ?? 0,
      showWaiting,
      refresh,
      /** After adding something here: show it at once */
      reload: () => refresh().then(showWaiting),
    }),
    [data, entry, error, limit, query.page, refresh, showWaiting],
  );
}

/** Rows that are already loaded in full, in the shape List expects */
export function asList<T extends { _id: string }>(
  rows: T[] | undefined,
  { error, refresh }: { error: boolean; refresh: () => Promise<void> },
): ListState<T> {
  return {
    rows: rows ?? [],
    total: rows?.length ?? 0,
    pages: 1,
    page: 1,
    limit: rows?.length ?? 0,
    raw: undefined,
    loading: !rows && !error,
    switching: false,
    error: error && !rows,
    waiting: 0,
    showWaiting: () => {},
    refresh,
    reload: refresh,
  };
}

export type ListState<T extends { _id: string }> = ReturnType<typeof useList<T>>;
