"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { SECTIONS, sectionOf } from "@/lib/nav";
import { lastUrl, markReturning, wasOpenedInApp } from "@/lib/navMemory";
import { cn } from "@/lib/utils";

/** The list a detail page belongs to */
export function parentOf(path: string) {
  const s = sectionOf(path) ?? SECTIONS[0];
  return s.tabs?.find((t) => path.startsWith(t.href)) ?? { href: s.href, label: s.label };
}

export default function BackButton({ className, children }: { className?: string; children?: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const parent = parentOf(path);
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => {
        if (wasOpenedInApp(path)) return router.back();
        markReturning();
        router.push(lastUrl(parent.href), { scroll: false });
      }}
      className={cn("inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:h-9", className)}
    >
      <ChevronLeft size={18} />
      {children ?? "Back"}
    </button>
  );
}
