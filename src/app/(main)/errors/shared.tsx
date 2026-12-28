import { confirmAction } from "@/components/Confirm";
import Status, { type Tone } from "@/components/Status";
import { saved } from "@/components/Toaster";
import api from "@/lib/api";
import { reloadAttention } from "@/lib/attention";

const KINDS: Record<string, string> = {
  stuck_phase: "Stuck phase",
  hella_stuck: "الحلة loading stuck",
  js_stall: "Freeze",
  fatal: "Crash",
  js_error: "Error",
  promise: "Unhandled promise",
  boundary: "Screen error",
  hella_page: "الحلة page error",
  console: "console.error",
};
const SEVERE = ["fatal", "stuck_phase", "hella_stuck", "js_stall"];

export const KIND_OPTIONS = [{ value: "all", label: "All" }, ...Object.entries(KINDS).map(([value, label]) => ({ value, label }))];

export const Kind = ({ kind }: { kind: string }) => <Status tone={SEVERE.includes(kind) ? "red" : "grey"}>{KINDS[kind] ?? kind}</Status>;

export type ErrorState = "open" | "fixed" | "back" | "ignored";
const STATES: Partial<Record<ErrorState, { label: string; tone: Tone }>> = {
  fixed: { label: "Fixed", tone: "green" },
  back: { label: "Came back", tone: "orange" },
  ignored: { label: "Ignored", tone: "grey" },
};

/** Fixed, came back, ignored, or new since the last update */
export function Mark({ state, isNew }: { state: ErrorState; isNew?: boolean }) {
  const s = STATES[state];
  if (s) return <Status tone={s.tone}>{s.label}</Status>;
  return isNew ? <Status tone="blue">New</Status> : null;
}

/** Returns true once saved */
export async function markError(key: string, status: "fixed" | "ignored" | "open") {
  if (status === "ignored") {
    const ok = await confirmAction({
      title: "Ignore this error?",
      body: "It leaves the open list even when it happens again. You can undo this under Ignored.",
      confirm: "Ignore",
    });
    if (!ok) return false;
  }
  try {
    await api.put("/admin/client-logs/mark", { key, status });
    saved(status === "fixed" ? "Marked as fixed" : status === "ignored" ? "Ignored" : "Back in the open list");
    reloadAttention();
    return true;
  } catch {
    return false;
  }
}
