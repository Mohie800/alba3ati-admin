"use client";

import api from "@/lib/api";
import { setCached, useCached } from "@/lib/cache";

export interface Attention {
  reports: number;
  messages: number;
  suspicious: number;
  /** Accounts stopped by the speed check */
  frozen: number;
  newErrors: number;
}

const load = async () => (await api.get("/admin/attention")).data.data as Attention;

export const useAttention = () => useCached<Attention>("attention", load, { every: 60000 });

/** Call after handling a report, message, suspicious group or error */
export const reloadAttention = () => load().then((d) => setCached("attention", d)).catch(() => {});
