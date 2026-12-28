import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONES = {
  red: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  orange: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  blue: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  indigo: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  violet: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
  grey: "text-muted-foreground",
};
export type Tone = keyof typeof TONES;

export default function Status({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <Badge variant="outline" className={cn(TONES[tone], className)}>
      {children}
    </Badge>
  );
}
