"use client";

import { useEffect, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface SearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

/** Search and filters in one row. On a phone the filters open in a sheet. */
export function FilterBar({
  search,
  activeCount = 0,
  onClear,
  children,
}: {
  search?: SearchProps;
  activeCount?: number;
  onClear?: () => void;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const inSheet = activeCount - (search?.value ? 1 : 0);
  return (
    <div className="mb-2 flex items-center gap-2 md:flex-wrap">
      {search && <FilterSearch {...search} />}
      {children && (
        <>
          <Button
            variant="outline"
            onClick={() => setOpen(true)}
            className={cn("px-3 md:hidden", !search && "flex-1", inSheet > 0 && "border-primary/60")}
          >
            <SlidersHorizontal size={16} />
            Filters
            <span className="w-4 text-left tabular-nums">{inSheet > 0 ? inSheet : ""}</span>
          </Button>
          <div className="hidden flex-wrap items-center gap-2 md:flex">{children}</div>
        </>
      )}
      {onClear && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className={cn("hidden text-muted-foreground md:inline-flex", activeCount === 0 && "md:invisible")}
        >
          <X size={14} />
          Clear
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="top-auto bottom-0 max-w-none translate-y-0 rounded-b-none md:hidden"
        >
          <DialogHeader>
            <DialogTitle>Filters</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 [&_[data-filter]]:w-full">{children}</div>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={activeCount === 0}
              onClick={() => {
                onClear?.();
                setOpen(false);
              }}
            >
              Clear
            </Button>
            <Button onClick={() => setOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Commits after typing pauses */
export function FilterSearch({ value, onChange, placeholder = "Search…" }: SearchProps) {
  const [draft, setDraft] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Follow outside changes (Clear) without undoing what is being typed
  if (value !== lastValue) {
    setLastValue(value);
    if (value !== draft.trim()) setDraft(value);
  }

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => stop, []);

  return (
    <div className="relative min-w-0 flex-1 md:w-72 md:flex-none">
      <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={draft}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pr-10 pl-9 md:h-8"
        onChange={(e) => {
          const v = e.target.value;
          setDraft(v);
          stop();
          timer.current = setTimeout(() => onChange(v.trim()), 350);
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          stop();
          onChange(draft.trim());
          e.currentTarget.blur();
        }}
      />
      {draft && (
        <button
          type="button"
          aria-label="Clear search"
          className="absolute top-0 right-0 flex h-full w-10 items-center justify-center text-muted-foreground hover:text-foreground"
          onClick={() => {
            stop();
            setDraft("");
            onChange("");
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

/** Dropdown whose label stays visible: "Status: Pending" */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  className?: string;
}) {
  const active = options[0] && value !== options[0].value;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        size="sm"
        data-filter
        aria-label={label}
        className={cn("w-auto justify-start gap-1.5 [&>svg]:ml-auto", active && "border-primary/60 bg-primary/5", className)}
      >
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** From and to dates (YYYY-MM-DD) */
export function FilterDateRange({
  from,
  to,
  onChange,
  label = "Date",
}: {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
  label?: string;
}) {
  const input = "h-11 min-w-0 flex-1 bg-transparent text-base outline-none md:h-8 md:text-sm dark:[color-scheme:dark]";
  return (
    <div
      data-filter
      className={cn("rounded-md border px-3 text-sm md:flex md:items-center md:gap-1.5 md:px-2", (from || to) && "border-primary/60 bg-primary/5")}
    >
      <span className="block pt-2 text-muted-foreground md:pt-0">{label}:</span>
      <span className="flex items-center gap-1.5">
        <input
          type="date"
          value={from}
          max={to || undefined}
          onChange={(e) => onChange({ from: e.target.value, to })}
          className={input}
          aria-label={`${label} from`}
        />
        <span className="text-muted-foreground">–</span>
        <input
          type="date"
          value={to}
          min={from || undefined}
          onChange={(e) => onChange({ from, to: e.target.value })}
          className={input}
          aria-label={`${label} to`}
        />
      </span>
    </div>
  );
}
