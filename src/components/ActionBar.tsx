import { cn } from "@/lib/utils";

/** The page's main actions, always visible above the bottom bar */
export default function ActionBar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "sticky bottom-(--bar) z-20 -mx-4 mt-4 flex items-center gap-2 border-t bg-background px-4 py-2.5 lg:mx-0 lg:px-0 max-md:[&>button]:min-w-0 max-md:[&>button]:flex-1",
        className,
      )}
    >
      {children}
    </div>
  );
}
