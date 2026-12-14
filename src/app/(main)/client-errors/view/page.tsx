"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useListParams, toQuery, useLatest } from "@/lib/useListParams";
import api from "@/lib/api";
import { KindBadge, fmtTime } from "../shared";

interface Log {
  _id: string;
  kind: string;
  key: string;
  message: string;
  stack: string;
  user: { _id: string; name: string } | null;
  roomId: string | null;
  phase: string | null;
  mode: string | null;
  screen: string | null;
  app: string | null;
  update: string | null;
  platform: string | null;
  count: number;
  data: Record<string, unknown> | null;
  crumbs: string[];
  createdAt: string;
}

const PAGE_SIZE = 20;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-sm truncate">{children ?? "—"}</div>
    </div>
  );
}

function Block({ title, text }: { title: string; text: string }) {
  if (!text) return null;
  return (
    <details className="group" open={title === "Events before it"}>
      <summary className="cursor-pointer text-xs font-medium text-muted-foreground select-none">{title}</summary>
      <pre className="mt-2 max-h-96 overflow-auto rounded-md bg-muted/60 p-3 text-xs leading-relaxed whitespace-pre-wrap break-all">
        {text}
      </pre>
    </details>
  );
}

function LogCard({ log }: { log: Log }) {
  return (
    <div className="rounded-xl border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <KindBadge kind={log.kind} />
        <span className="text-sm text-muted-foreground">{fmtTime(log.createdAt)}</span>
        {log.count > 1 && <span className="text-xs text-muted-foreground">×{log.count} on this phone</span>}
      </div>
      <div className="font-mono text-xs break-all">{log.message}</div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Field label="Player">
          {log.user ? (
            <Link className="underline underline-offset-2" href={`/players/${log.user._id}`}>
              {log.user.name}
            </Link>
          ) : null}
        </Field>
        <Field label="Room / phase">
          {log.roomId ? `${log.roomId} · ${log.mode ?? "?"} · ${log.phase ?? "?"}` : null}
        </Field>
        <Field label="Screen">{log.screen}</Field>
        <Field label="App">
          <span className="font-mono text-xs">
            {log.app} · {log.update?.slice(0, 8)} · {log.platform}
          </span>
        </Field>
      </div>
      <Block title="Events before it" text={(log.crumbs || []).join("\n")} />
      <Block title="Details" text={log.data ? JSON.stringify(log.data, null, 2) : ""} />
      <Block title="Stack" text={log.stack} />
    </div>
  );
}

export default function ClientErrorReportsPage() {
  const { params, set, ready } = useListParams({ page: "1", key: "", user: "", from: "", to: "" });
  const latest = useLatest();
  const [logs, setLogs] = useState<Log[]>([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchLogs = useCallback(async () => {
    if (!ready) return;
    const isLatest = latest();
    setLoading(true);
    try {
      setError(false);
      const { data } = await api.get("/admin/client-logs", { params: { ...toQuery(params), limit: PAGE_SIZE } });
      if (!isLatest()) return;
      setLogs(data.data.logs);
      setPages(data.data.pages);
      setTotal(data.data.total ?? 0);
    } catch {
      if (isLatest()) setError(true);
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, [params, ready, latest]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const page = Number(params.page);
  return (
    <>
      <PageHeader
        title="Client error reports"
        description={params.key || (params.user ? `Player ${params.user}` : "All reports")}
        backHref="/client-errors"
        backLabel="Client errors"
      />
      {error ? (
        <ErrorState title="Failed to load reports" onRetry={fetchLogs} />
      ) : (
        <div className="space-y-3">
          <div className="text-sm text-muted-foreground min-h-5">{loading ? "" : `${total} reports`}</div>
          {loading && logs.length === 0
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)
            : logs.map((l) => <LogCard key={l._id} log={l} />)}
          {pages > 1 && (
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>
                Previous
              </Button>
              <span className="text-sm tabular-nums">
                {page} / {pages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => set({ page: String(page + 1) })}>
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
