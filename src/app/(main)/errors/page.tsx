"use client";

import DateFilter from "@/components/DateFilter";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { type Column } from "@/components/List";
import Time from "@/components/Time";
import { count } from "@/lib/format";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";
import { KIND_OPTIONS, Kind, Mark, type ErrorState } from "./shared";

interface Group {
  _id: string;
  key: string;
  kind: string;
  message: string;
  total: number;
  users: number;
  updates: string[];
  lastAt: string;
  isNew: boolean;
  state: ErrorState;
}

const Message = ({ g }: { g: Group }) => <span className="line-clamp-2 text-sm break-words whitespace-normal">{g.message || g.key}</span>;

const columns: Column<Group>[] = [
  { key: "kind", label: "Kind", render: (g) => <Kind kind={g.kind} /> },
  { key: "message", label: "Problem", className: "max-w-xl", render: (g) => <Message g={g} /> },
  { key: "mark", label: "", render: (g) => <Mark state={g.state} isNew={g.isNew} /> },
  { key: "total", label: "Times", sortKey: "total", className: "text-right tabular-nums", render: (g) => g.total },
  { key: "users", label: "Players", sortKey: "users", className: "text-right tabular-nums", render: (g) => g.users },
  { key: "last", label: "Last seen", sortKey: "lastAt", render: (g) => <Time value={g.lastAt} /> },
];

export default function ErrorsPage() {
  const { params, set, reset, activeCount } = useListParams({
    page: "1",
    search: "",
    status: "open",
    kind: "all",
    from: "",
    to: "",
    sort: "-lastAt",
  });
  // "all" is a real value here, so only empty params are dropped
  const { status, ...rest } = params;
  const list = useList<Group>("/admin/client-logs/groups", "groups", { ...toQuery(rest), status }, { every: 60000 });

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Message, room, player or update" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Show"
          value={params.status}
          onChange={(value) => set({ status: value })}
          options={[
            { value: "open", label: "Open" },
            { value: "new", label: "New since the last update" },
            { value: "fixed", label: "Fixed" },
            { value: "ignored", label: "Ignored" },
            { value: "all", label: "All" },
          ]}
        />
        <FilterSelect label="Kind" value={params.kind} onChange={(kind) => set({ kind })} options={KIND_OPTIONS} />
        <DateFilter params={params} set={set} />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        href={(g) => {
          const q = new URLSearchParams({ key: g.key, ...toQuery({ from: params.from, to: params.to }) });
          return `/errors/view?${q}`;
        }}
        card={(g) => (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Kind kind={g.kind} />
              <Mark state={g.state} isNew={g.isNew} />
            </div>
            <Message g={g} />
            <p className="flex justify-between gap-3 text-[length:var(--text-meta)] text-muted-foreground tabular-nums">
              <span>
                {count(g.total, "time")} · {count(g.users, "player")}
              </span>
              <Time value={g.lastAt} />
            </p>
          </div>
        )}
        noun={["error", "errors"]}
        empty={params.status === "open" && activeCount === 0 ? "No open errors" : "No errors match these filters"}
        onPage={(p) => set({ page: String(p) })}
        sort={params.sort}
        onSort={(sort) => set({ sort })}
        activeCount={activeCount}
        onClear={reset}
      />
    </>
  );
}
