"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import ErrorState from "@/components/ErrorState";
import DataTable, { Column } from "@/components/DataTable";
import { FilterBar, FilterSearch, FilterSelect, FilterDateRange } from "@/components/FilterBar";
import { useListParams, toQuery, useLatest } from "@/lib/useListParams";
import api from "@/lib/api";
import { KIND_OPTIONS, KindBadge, fmtTime } from "./shared";

interface Group {
  _id: string;
  key: string;
  kind: string;
  message: string;
  total: number;
  reports: number;
  users: number;
  updates: string[];
  firstAt: string;
  lastAt: string;
}

const PAGE_SIZE = 25;

export default function ClientErrorsPage() {
  const router = useRouter();
  const { params, set, reset, activeCount, ready } = useListParams({
    page: "1",
    search: "",
    kind: "all",
    sort: "-lastAt",
    from: "",
    to: "",
  });
  const latest = useLatest();
  const [groups, setGroups] = useState<Group[]>([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchGroups = useCallback(async () => {
    if (!ready) return;
    const isLatest = latest();
    setLoading(true);
    try {
      setError(false);
      const { data } = await api.get("/admin/client-logs/groups", {
        params: { ...toQuery(params), limit: PAGE_SIZE },
      });
      if (!isLatest()) return;
      setGroups(data.data.groups);
      setPages(data.data.pages);
      setTotal(data.data.total ?? 0);
    } catch {
      if (isLatest()) setError(true);
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, [params, ready, latest]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const columns: Column<Group>[] = [
    { key: "kind", label: "Kind", render: (g) => <KindBadge kind={g.kind} /> },
    {
      key: "message",
      label: "Problem",
      render: (g) => (
        <span className="font-mono text-xs break-all line-clamp-2" title={g.message}>
          {g.message || g.key}
        </span>
      ),
    },
    {
      key: "total",
      label: "Times",
      className: "text-right",
      render: (g) => <span className="tabular-nums font-medium">{g.total}</span>,
    },
    {
      key: "users",
      label: "Players",
      className: "text-right",
      render: (g) => <span className="tabular-nums">{g.users}</span>,
    },
    {
      key: "updates",
      label: "App updates",
      render: (g) => (
        <span className="font-mono text-xs text-muted-foreground">
          {g.updates.map((u) => (u === "embedded" ? u : u.slice(0, 8))).join(", ") || "—"}
        </span>
      ),
    },
    { key: "lastAt", label: "Last seen", render: (g) => fmtTime(g.lastAt) },
  ];

  return (
    <>
      <PageHeader
        title="Client errors"
        description="Errors, crashes and hangs reported by players' apps (kept 30 days). Open a row for each report with the events that led to it."
      />
      <FilterBar activeCount={activeCount} onClear={reset}>
        <FilterSearch
          value={params.search}
          onChange={(search) => set({ search })}
          placeholder="Message, room code, player id or update id…"
        />
        <FilterSelect label="Kind" value={params.kind} onChange={(kind) => set({ kind })} options={KIND_OPTIONS} />
        <FilterSelect
          label="Sort"
          value={params.sort}
          onChange={(sort) => set({ sort })}
          options={[
            { value: "-lastAt", label: "Last seen" },
            { value: "-total", label: "Most times" },
            { value: "-users", label: "Most players" },
          ]}
        />
        <FilterDateRange from={params.from} to={params.to} onChange={(r) => set(r)} />
      </FilterBar>

      {error ? (
        <ErrorState title="Failed to load client errors" onRetry={fetchGroups} />
      ) : (
        <DataTable
          columns={columns}
          data={groups}
          page={Number(params.page)}
          pages={pages}
          total={total}
          pageSize={PAGE_SIZE}
          loading={loading}
          onPageChange={(p) => set({ page: String(p) })}
          onRowClick={(g) => {
            const q = new URLSearchParams({ key: g.key });
            if (params.from) q.set("from", params.from);
            if (params.to) q.set("to", params.to);
            router.push(`/client-errors/view?${q}`);
          }}
          emptyMessage={activeCount === 0 ? "No client errors reported" : "No client errors match these filters"}
          minWidth={820}
        />
      )}
    </>
  );
}
