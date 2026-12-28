"use client";

import { useSyncExternalStore } from "react";

export const PERIODS = [7, 14, 30, 90];
const KEY = "analyticsDays";
const listeners = new Set<() => void>();

const read = () => {
  const n = Number(sessionStorage.getItem(KEY));
  return PERIODS.includes(n) ? n : 30;
};

export function setPeriod(days: number) {
  sessionStorage.setItem(KEY, String(days));
  listeners.forEach((fn) => fn());
}

/** Days shown on every Analytics tab */
export const usePeriod = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    read,
    () => 30,
  );
