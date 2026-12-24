"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import ErrorState from "@/components/ErrorState";
import DataTable, { Column } from "@/components/DataTable";
import StatsCard from "@/components/StatsCard";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarClock, Gamepad2, Users } from "lucide-react";
import { useListParams, useLatest } from "@/lib/useListParams";
import api from "@/lib/api";
import { GroupCard, HellaRoomCard } from "./GroupCard";
import { PlayerLink, fmtTime, weekOptions, type Report, type SuspectRow } from "./shared";

export default function SuspiciousGamesPage() {
  const { params, set, ready } = useListParams({ week: "current" });
  const latest = useLatest();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchReport = useCallback(async () => {
    if (!ready) return;
    const isLatest = latest();
    setLoading(true);
    try {
      setError(false);
      const { data } = await api.get("/admin/suspicious-games", {
        params: params.week === "current" ? {} : { week: params.week },
      });
      if (isLatest()) setReport(data.data);
    } catch {
      if (isLatest()) setError(true);
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, [params.week, ready, latest]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const hellaRooms = report?.hellaRooms ?? [];
  const flagged = [...(report?.groups ?? []), ...hellaRooms].reduce((n, g) => n + g.games.length, 0);
  const partial =
    report && (!report.recordsFrom || new Date(report.recordsFrom) > new Date(report.startsAt));

  const columns: Column<SuspectRow>[] = [
    { key: "player", label: "Player", render: (p) => <PlayerLink user={p.user} /> },
    {
      key: "farmed",
      label: "Flagged wins",
      className: "text-right",
      render: (p) => <span className="tabular-nums font-semibold">{p.farmed}</span>,
    },
    {
      key: "wins",
      label: "Wins this week",
      className: "text-right",
      render: (p) => <span className="tabular-nums">{p.wins}</span>,
    },
    {
      key: "rank",
      label: "Rank",
      className: "text-right",
      render: (p) => (
        <span className={`tabular-nums ${p.rank && p.rank <= 3 ? "font-semibold text-amber-600 dark:text-amber-400" : ""}`}>
          {p.rank ? `#${p.rank}` : "—"}
        </span>
      ),
    },
    {
      key: "after",
      label: "Without flagged wins",
      className: "text-right",
      render: (p) => (
        <span className="tabular-nums text-muted-foreground">
          {p.winsAfter} wins · {p.rankAfter ? `#${p.rankAfter}` : "unranked"}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Suspicious games"
        description="Games that look like farmed wins. This page only shows them: nothing is removed or punished automatically."
      />
      <FilterBar>
        <FilterSelect
          label="Week"
          value={params.week}
          onChange={(week) => set({ week })}
          options={weekOptions()}
          className="min-w-[17rem]"
        />
      </FilterBar>

      {error ? (
        <ErrorState title="Failed to load suspicious games" onRetry={fetchReport} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-2">
            <StatsCard
              label="Flagged games"
              value={flagged}
              hint={`of ${report?.checked ?? 0} checked`}
              icon={<Gamepad2 />}
              tone="red"
              loading={loading}
            />
            <StatsCard
              label="Players with flagged wins"
              value={report?.players.length ?? 0}
              hint={`${report?.players.filter((p) => p.rank && p.rank <= 3).length ?? 0} in the top 3`}
              icon={<Users />}
              tone="amber"
              loading={loading}
            />
            <StatsCard
              label="Week ends"
              value={report ? fmtTime(report.endsAt) : "—"}
              hint="Khartoum time"
              icon={<CalendarClock />}
              tone="sky"
              loading={loading}
            />
          </div>
          <p className="text-xs text-muted-foreground mb-6 min-h-4">
            {!loading && partial
              ? report.recordsFrom
                ? `Games are recorded since ${fmtTime(report.recordsFrom)}; earlier ones can't be checked here.`
                : "No finished games have been recorded yet."
              : ""}
          </p>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Players</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={columns}
                data={report?.players ?? []}
                page={1}
                pages={1}
                loading={loading}
                onPageChange={() => {}}
                emptyMessage="No flagged wins this week"
                minWidth={680}
              />
            </CardContent>
          </Card>

          <h2 className="text-lg font-semibold">Classic games by group</h2>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Flagged when the setup is one-sided, when at least half the players are الدمازين and the
            village wins in round 1, when the same group has 3 round-1 village wins within 5 games, or when
            two players in the game are on the same phone.
          </p>
          {loading ? (
            <Skeleton className="h-40 rounded-xl" />
          ) : report?.groups.length ? (
            <div className="space-y-4">
              {report.groups.map((g) => (
                <GroupCard key={g._id} group={g} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed h-40 flex items-center justify-center text-sm text-muted-foreground">
              No suspicious classic games this week
            </div>
          )}

          <h2 className="text-lg font-semibold mt-8">
            <bdi>الحلة</bdi> games by room
          </h2>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Flagged when the village wins 7 of 10 games in a row in one room on the first night, or when
            two players in the game are on the same phone. Friends who play well together can look the
            same, so check the votes before acting.
          </p>
          {loading ? (
            <Skeleton className="h-40 rounded-xl" />
          ) : hellaRooms.length ? (
            <div className="space-y-4">
              {hellaRooms.map((r) => (
                <HellaRoomCard key={r._id} room={r} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed h-40 flex items-center justify-center text-sm text-muted-foreground">
              No suspicious الحلة games this week
            </div>
          )}
        </>
      )}
    </>
  );
}
