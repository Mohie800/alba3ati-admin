import { cn } from "@/lib/utils";

/** Titled block of a page */
export default function Panel({
  title,
  action,
  children,
  className,
  flush = false,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Rows that touch the panel's edges */
  flush?: boolean;
}) {
  return (
    <section className={cn("mb-4 overflow-hidden rounded-xl border bg-card", className)}>
      {title && (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-1">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={flush ? "" : "p-4"}>{children}</div>
    </section>
  );
}
