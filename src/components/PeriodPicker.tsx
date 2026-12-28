"use client";

import { PERIODS, setPeriod, usePeriod } from "@/lib/period";
import { cn } from "@/lib/utils";

/** One period for all Analytics tabs */
export default function PeriodPicker() {
  const days = usePeriod();
  return (
    <div role="group" aria-label="Period" className="mb-4 flex rounded-lg bg-muted p-0.5 md:w-fit">
      {PERIODS.map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={days === p}
          onClick={() => setPeriod(p)}
          className={cn(
            "h-10 flex-1 rounded-md text-sm font-medium whitespace-nowrap md:h-8 md:px-4",
            days === p ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {p} days
        </button>
      ))}
    </div>
  );
}
