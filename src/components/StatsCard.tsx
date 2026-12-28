import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { TrendingDown, TrendingUp } from "lucide-react";
import { type ReactNode } from "react";

export type StatsTone =
  | "default"
  | "sky"
  | "emerald"
  | "amber"
  | "violet"
  | "rose"
  | "indigo"
  | "cyan"
  | "orange"
  | "red"
  | "teal";

const TONE_STYLES: Record<StatsTone, { wrap: string; icon: string }> = {
  default: {
    wrap: "bg-muted text-muted-foreground",
    icon: "text-muted-foreground",
  },
  sky: {
    wrap: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    icon: "text-sky-600 dark:text-sky-400",
  },
  emerald: {
    wrap: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    icon: "text-emerald-600 dark:text-emerald-400",
  },
  amber: {
    wrap: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    icon: "text-amber-600 dark:text-amber-400",
  },
  violet: {
    wrap: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    icon: "text-violet-600 dark:text-violet-400",
  },
  rose: {
    wrap: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    icon: "text-rose-600 dark:text-rose-400",
  },
  indigo: {
    wrap: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    icon: "text-indigo-600 dark:text-indigo-400",
  },
  cyan: {
    wrap: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
    icon: "text-cyan-600 dark:text-cyan-400",
  },
  orange: {
    wrap: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
    icon: "text-orange-600 dark:text-orange-400",
  },
  red: {
    wrap: "bg-red-500/10 text-red-600 dark:text-red-400",
    icon: "text-red-600 dark:text-red-400",
  },
  teal: {
    wrap: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
    icon: "text-teal-600 dark:text-teal-400",
  },
};

interface StatsCardProps {
  label: string;
  value: number | string;
  icon: ReactNode;
  tone?: StatsTone;
  hint?: string;
  /** Positive numbers render in green with an up arrow, negative in red with down arrow */
  trend?: { value: number; label?: string };
  loading?: boolean;
}

export default function StatsCard({
  label,
  value,
  icon,
  tone = "default",
  hint,
  trend,
  loading,
}: StatsCardProps) {
  const t = TONE_STYLES[tone];
  const trendUp = trend && trend.value > 0;
  const trendDown = trend && trend.value < 0;

  return (
    <Card className="relative overflow-hidden py-0 md:py-0">
      <CardContent className="relative p-4 md:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {label}
            </p>
            <div className="mt-2 text-2xl leading-none font-semibold tabular-nums">
              {loading ? <Skeleton className="h-6 w-16" /> : value}
            </div>
            {(hint || trend) && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                {trend && !loading && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 font-medium",
                      trendUp && "text-emerald-600 dark:text-emerald-400",
                      trendDown && "text-rose-600 dark:text-rose-400",
                      !trendUp && !trendDown && "text-muted-foreground",
                    )}
                  >
                    {trendUp && <TrendingUp size={12} />}
                    {trendDown && <TrendingDown size={12} />}
                    {trendUp ? "+" : ""}
                    {trend.value}
                    {trend.label ? (trend.label.startsWith("%") ? trend.label : ` ${trend.label}`) : ""}
                  </span>
                )}
                {hint && (
                  <span className="text-muted-foreground">{loading ? "\u00a0" : hint}</span>
                )}
              </div>
            )}
          </div>
          <div
            className={cn(
              "hidden shrink-0 w-9 h-9 rounded-lg items-center justify-center md:flex",
              t.wrap,
            )}
          >
            <span className={cn("[&_svg]:!size-5", t.icon)}>{icon}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
