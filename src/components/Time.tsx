"use client";

import { useState } from "react";
import { usePoll } from "@/lib/cache";
import { fmtAgo, fmtDateTime } from "@/lib/format";

/** "5 min ago" for the last day, the full date before that */
export default function Time({ value, className }: { value: string | number | Date; className?: string }) {
  const [, tick] = useState(0);
  usePoll(() => tick((n) => n + 1), 60000);
  return (
    <time title={fmtDateTime(value)} className={className}>
      {fmtAgo(value)}
    </time>
  );
}
