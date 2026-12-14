import { Badge } from "@/components/ui/badge";

export const KIND_OPTIONS = [
  { value: "all", label: "All" },
  { value: "stuck_phase", label: "Stuck phase" },
  { value: "hella_stuck", label: "Hella load stuck" },
  { value: "js_stall", label: "JS freeze" },
  { value: "fatal", label: "Crash (JS)" },
  { value: "js_error", label: "JS error" },
  { value: "promise", label: "Unhandled promise" },
  { value: "boundary", label: "Screen error" },
  { value: "hella_page", label: "Hella page error" },
  { value: "console", label: "console.error" },
];

export const kindLabel = (k: string) => KIND_OPTIONS.find((o) => o.value === k)?.label ?? k;

export function KindBadge({ kind }: { kind: string }) {
  const hot = ["fatal", "stuck_phase", "hella_stuck", "js_stall"].includes(kind);
  return hot ? (
    <Badge className="bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30 hover:bg-red-500/15">
      {kindLabel(kind)}
    </Badge>
  ) : (
    <Badge variant="outline">{kindLabel(kind)}</Badge>
  );
}

export const fmtTime = (s: string) =>
  new Date(s).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
