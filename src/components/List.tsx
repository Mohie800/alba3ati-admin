"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import ErrorState from "@/components/ErrorState";
import { count, num } from "@/lib/format";
import type { ListState } from "@/lib/useList";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  label: string;
  render: (item: T) => React.ReactNode;
  /** Applied to the th and td, e.g. "text-right" */
  className?: string;
  /** API sort field; makes the column sortable */
  sortKey?: string;
}

interface ListProps<T extends { _id: string }> {
  list: ListState<T>;
  /** Desktop table */
  columns: Column<T>[];
  /** Phone card */
  card: (item: T) => React.ReactNode;
  /** Page a row opens */
  href?: (item: T) => string;
  onOpen?: (item: T) => void;
  noun: [one: string, many: string];
  empty: string;
  onPage?: (page: number) => void;
  sort?: string;
  onSort?: (sort: string) => void;
  activeCount?: number;
  onClear?: () => void;
  /** Extra controls on the count line */
  actions?: React.ReactNode;
}

export default function List<T extends { _id: string }>({
  list,
  columns,
  card,
  href,
  onOpen,
  noun,
  empty,
  onPage,
  sort,
  onSort,
  activeCount = 0,
  onClear,
  actions,
}: ListProps<T>) {
  const router = useRouter();
  const { rows, total, pages, page, limit, loading, switching, waiting } = list;
  const tappable = !!(href || onOpen);
  const open = (item: T) => (href ? router.push(href(item)) : onOpen?.(item));
  const sortable = columns.filter((c) => c.sortKey);
  const goTo = (p: number) => {
    onPage?.(p);
    window.scrollTo(0, 0);
  };

  if (list.error) return <ErrorState title={`Could not load ${noun[1]}`} onRetry={list.refresh} />;

  return (
    <div>
      {/* Same height while loading, empty, or with new rows waiting */}
      <div className="flex h-13 items-center gap-2 text-sm text-muted-foreground md:h-11">
        <span className="min-w-0 truncate" role="status">
          {loading ? "Loading…" : count(total, ...noun)}
        </span>
        {activeCount > 0 && onClear && (
          <button type="button" onClick={onClear} className="h-full shrink-0 px-1 font-medium text-foreground underline underline-offset-4 md:hidden">
            Clear
          </button>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {waiting > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                list.showWaiting();
                window.scrollTo(0, 0);
              }}
            >
              {waiting} new
            </Button>
          )}
          {actions}
          {onSort && sortable.length > 0 && (
            <Select value={sort} onValueChange={onSort}>
              <SelectTrigger aria-label="Sort" className="border-0 px-1 shadow-none md:hidden dark:bg-transparent">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {sortable.flatMap((c) => [
                  <SelectItem key={`-${c.sortKey}`} value={`-${c.sortKey}`}>
                    {c.label} ↓
                  </SelectItem>,
                  <SelectItem key={c.sortKey} value={c.sortKey!}>
                    {c.label} ↑
                  </SelectItem>,
                ])}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <div className={cn("overflow-hidden rounded-xl border bg-card", switching && "opacity-60")} aria-busy={loading || switching}>
        {!loading && rows.length === 0 ? (
          <div className="flex h-60 flex-col items-center justify-center gap-2 px-6 text-center text-muted-foreground">
            <Inbox size={22} />
            <p className="text-sm">{empty}</p>
          </div>
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {loading
                ? Array.from({ length: 8 }, (_, i) => (
                    <li key={i} className="space-y-2.5 px-4 py-3.5">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3.5 w-56" />
                    </li>
                  ))
                : rows.map((item) => (
                    <li key={item._id} className={cn("relative min-h-14 px-4 py-3", tappable && "active:bg-accent")}>
                      {href ? (
                        <Link href={href(item)} aria-label="Open" className="absolute inset-0" />
                      ) : (
                        onOpen && (
                          <button type="button" aria-label="Open" onClick={() => onOpen(item)} className="absolute inset-0" />
                        )
                      )}
                      {/* Taps go to the row's link, except on links and buttons inside the card */}
                      <div
                        className={cn(
                          tappable &&
                            "pointer-events-none relative [&_a]:pointer-events-auto [&_button]:pointer-events-auto",
                        )}
                      >
                        {card(item)}
                      </div>
                    </li>
                  ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {columns.map((col) => {
                      const dir = sort === col.sortKey ? "ascending" : sort === `-${col.sortKey}` ? "descending" : undefined;
                      const Icon = dir === "ascending" ? ArrowUp : dir === "descending" ? ArrowDown : ArrowUpDown;
                      return (
                        <TableHead
                          key={col.key}
                          aria-sort={col.sortKey ? dir : undefined}
                          className={cn("bg-muted/40 text-xs font-medium text-muted-foreground", col.className)}
                        >
                          {col.sortKey && onSort ? (
                            <button
                              type="button"
                              onClick={() => onSort(sort === `-${col.sortKey}` ? col.sortKey! : `-${col.sortKey}`)}
                              className={cn("inline-flex h-9 items-center gap-1 hover:text-foreground", dir && "text-foreground")}
                            >
                              {col.label}
                              <Icon size={12} className={cn(!dir && "opacity-40")} />
                            </button>
                          ) : (
                            col.label
                          )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading
                    ? Array.from({ length: 8 }, (_, i) => (
                        <TableRow key={i} className="h-12 hover:bg-transparent">
                          {columns.map((col, ci) => (
                            <TableCell key={col.key} className={col.className}>
                              <Skeleton className={cn("inline-block h-4", ci === 0 ? "w-32" : "w-16")} />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    : rows.map((item) => (
                        <TableRow
                          key={item._id}
                          onClick={tappable ? () => open(item) : undefined}
                          className={cn("h-12", tappable && "cursor-pointer")}
                        >
                          {columns.map((col) => (
                            <TableCell key={col.key} className={col.className}>
                              {col.render(item)}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>

      {onPage && pages > 1 && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => goTo(page - 1)}>
            <ChevronLeft />
            Previous
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums">
            {num((page - 1) * limit + 1)}–{num(Math.min(page * limit, total))} of {num(total)}
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => goTo(page + 1)}>
            Next
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}

/** Usual two-line phone card: title and badge, then details and a value on the right */
export function CardRow({
  title,
  badge,
  detail,
  side,
  children,
}: {
  title: React.ReactNode;
  badge?: React.ReactNode;
  detail?: React.ReactNode;
  side?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <>
      <div className="flex min-h-6 items-center justify-between gap-3">
        <div className="min-w-0 truncate text-sm font-medium">{title}</div>
        <div className="flex shrink-0 items-center gap-1.5 text-sm">{badge}</div>
      </div>
      {(detail || side) && (
        <div className="mt-0.5 flex items-center justify-between gap-3 text-[length:var(--text-meta)] text-muted-foreground">
          <div className="min-w-0 truncate">{detail}</div>
          <div className="shrink-0 tabular-nums">{side}</div>
        </div>
      )}
      {children}
    </>
  );
}
