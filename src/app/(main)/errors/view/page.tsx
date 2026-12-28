"use client";

import { useState } from "react";
import ActionBar from "@/components/ActionBar";
import ErrorStateCard from "@/components/ErrorState";
import PageHeader from "@/components/PageHeader";
import PlayerLink from "@/components/PlayerLink";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { count, fmtDateTime } from "@/lib/format";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";
import { Kind, Mark, markError, type ErrorState } from "../shared";

interface Log {
  _id: string;
  kind: string;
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

function Block({ title, text, open }: { title: string; text: string; open?: boolean }) {
  if (!text) return null;
  return (
    <details open={open}>
      <summary className="flex h-11 cursor-pointer items-center text-sm font-medium md:h-8">{title}</summary>
      <pre className="max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs leading-relaxed break-all whitespace-pre-wrap">{text}</pre>
    </details>
  );
}

function LogCard({ log }: { log: Log }) {
  const facts: [string, React.ReactNode][] = [
    ["Player", log.user ? <PlayerLink key="p" user={log.user} /> : "Not signed in"],
    ["Room", log.roomId ? `${log.roomId} · ${log.mode ?? "?"} · ${log.phase ?? "?"}` : "–"],
    ["Screen", log.screen || "–"],
    ["App", [log.app, log.update?.slice(0, 8), log.platform].filter(Boolean).join(" · ") || "–"],
  ];
  return (
    <section className="space-y-2 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Kind kind={log.kind} />
        {fmtDateTime(log.createdAt)}
        {log.count > 1 && ` · ${log.count} times on this phone`}
      </div>
      <p className="text-sm break-words">{log.message}</p>
      <dl className="grid grid-cols-[4rem_1fr] gap-x-3 gap-y-1 text-sm md:grid-cols-[4rem_1fr_4rem_1fr]">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <Block title="Events before it" text={(log.crumbs || []).join("\n")} open />
      <Block title="Details" text={log.data ? JSON.stringify(log.data, null, 2) : ""} />
      <Block title="Stack" text={log.stack} />
    </section>
  );
}

export default function ErrorReportsPage() {
  const { params, set } = useListParams({ page: "1", key: "", user: "", from: "", to: "" });
  const list = useList<Log>("/admin/client-logs", "logs", toQuery(params));
  const { state } = (list.raw ?? {}) as { state?: ErrorState };
  const [busy, setBusy] = useState(false);

  const mark = async (status: "fixed" | "ignored" | "open") => {
    setBusy(true);
    if (await markError(params.key, status)) await list.refresh();
    setBusy(false);
  };

  return (
    <>
      <PageHeader
        title={<span className="line-clamp-3 text-base">{list.rows[0]?.message ?? (params.user ? "Errors of one player" : "Error")}</span>}
        meta={list.loading ? "Loading…" : count(list.total, "report")}
        actions={state && <Mark state={state} />}
      />
      {list.error ? (
        <ErrorStateCard title="Could not load the reports" onRetry={list.refresh} />
      ) : (
        <div className="space-y-3">
          {list.loading && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-60 w-full rounded-xl" />)}
          {list.rows.map((l) => (
            <LogCard key={l._id} log={l} />
          ))}
          {list.pages > 1 && (
            <div className="flex items-center justify-between gap-2">
              <Button variant="outline" size="sm" disabled={list.page <= 1} onClick={() => set({ page: String(list.page - 1) })}>
                Previous
              </Button>
              <span className="text-xs text-muted-foreground tabular-nums">
                {list.page} of {list.pages}
              </span>
              <Button variant="outline" size="sm" disabled={list.page >= list.pages} onClick={() => set({ page: String(list.page + 1) })}>
                Next
              </Button>
            </div>
          )}
        </div>
      )}
      {params.key && state && (
        <ActionBar>
          {state === "fixed" || state === "ignored" ? (
            <Button variant="outline" onClick={() => mark("open")} disabled={busy}>
              Move back to open
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => mark("ignored")} disabled={busy}>
                Ignore
              </Button>
              <Button onClick={() => mark("fixed")} disabled={busy}>
                Fixed
              </Button>
            </>
          )}
        </ActionBar>
      )}
    </>
  );
}
