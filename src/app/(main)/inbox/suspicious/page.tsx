"use client";

import ErrorState from "@/components/ErrorState";
import { FilterSelect } from "@/components/FilterBar";
import { CardRow } from "@/components/List";
import Panel from "@/components/Panel";
import PlayerLink from "@/components/PlayerLink";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { reloadAttention } from "@/lib/attention";
import { setCached, useCached } from "@/lib/cache";
import { count, fmtDateTime } from "@/lib/format";
import { useListParams } from "@/lib/useListParams";
import FrozenAccounts from "./FrozenAccounts";
import { GroupCard } from "./GroupCard";
import { weekOptions, type Group, type HellaRoom, type Report } from "./shared";

export default function SuspiciousGamesPage() {
  const { params, set } = useListParams({ week: "current", show: "open" });
  const key = `suspicious:${params.week}`;
  const { data: report, error, refresh } = useCached(key, async () => {
    const { data } = await api.get("/admin/suspicious-games", {
      params: params.week === "current" ? {} : { week: params.week },
    });
    return data.data as Report;
  }, { keep: true });

  const review = async (item: Group | HellaRoom, reviewed: boolean) => {
    const mark = <T extends Group | HellaRoom>(list: T[]) =>
      list.map((g) => (g.key === item.key ? { ...g, reviewed, newSinceReview: 0 } : g));
    setCached<Report>(key, (r) => r && { ...r, groups: mark(r.groups), hellaRooms: mark(r.hellaRooms) });
    try {
      await api.put("/admin/suspicious-games/review", { key: item.key, games: item.games.length, reviewed });
      reloadAttention();
    } catch {
      refresh();
    }
  };

  const all = [
    ...(report?.groups ?? []).map((item) => ({ kind: "classic" as const, item })),
    ...(report?.hellaRooms ?? []).map((item) => ({ kind: "hella" as const, item })),
  ];
  const shown = params.show === "all" ? all : all.filter((g) => !g.item.reviewed);
  const partial = report && (!report.recordsFrom || new Date(report.recordsFrom) > new Date(report.startsAt));

  if (error && !report) return <ErrorState title="Could not load suspicious games" onRetry={refresh} />;

  return (
    <>
      <FrozenAccounts />
      <div className="mb-2 flex gap-2 max-md:[&>button]:min-w-0 max-md:[&>button]:flex-auto max-md:[&>button>span:first-child]:hidden">
        <FilterSelect label="Week" value={params.week} onChange={(week) => set({ week })} options={weekOptions()} />
        <FilterSelect
          label="Show"
          value={params.show}
          onChange={(show) => set({ show })}
          options={[
            { value: "open", label: "To review" },
            { value: "all", label: "All" },
          ]}
        />
      </div>
      <p className="mb-3 min-h-10 text-xs text-muted-foreground md:min-h-5">
        {report && (
          <>
            {count(report.checked, "game")} checked. Week ends {fmtDateTime(report.endsAt)}.
            {partial &&
              (report.recordsFrom
                ? ` Games are recorded since ${fmtDateTime(report.recordsFrom)}.`
                : " No finished games have been recorded yet.")}
          </>
        )}
      </p>

      <Panel title="Players with flagged wins" flush>
        {!report ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : report.players.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No flagged wins this week.</p>
        ) : (
          <ul className="divide-y">
            {report.players.map((p) => (
              <li key={p._id} className="px-4 py-3">
                <CardRow
                  title={<PlayerLink user={p.user} />}
                  badge={
                    <span className={p.rank && p.rank <= 3 ? "font-semibold text-amber-600 dark:text-amber-400" : ""}>
                      {p.rank ? `Rank ${p.rank}` : "Unranked"}
                    </span>
                  }
                  detail={`${p.farmed} of ${count(p.wins, "win")} flagged`}
                  side={`without them: ${p.winsAfter} ${p.winsAfter === 1 ? "win" : "wins"}, ${p.rankAfter ? `rank ${p.rankAfter}` : "unranked"}`}
                />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {report && <h2 className="mt-6 mb-3 text-sm font-semibold">Groups of games</h2>}
      {!report ? null : shown.length === 0 ? (
        <div className="flex h-32 items-center justify-center rounded-xl border border-dashed px-6 text-center text-sm text-muted-foreground">
          {all.length ? "Everything is reviewed. Choose All to see it again." : "No suspicious games this week"}
        </div>
      ) : (
        shown.map((g) => <GroupCard key={g.item.key} {...g} onReview={(r) => review(g.item, r)} />)
      )}

      <details className="mt-4 text-sm text-muted-foreground">
        <summary className="flex h-11 cursor-pointer items-center md:h-8">How games are flagged</summary>
        <div className="space-y-2">
          <p>
            Classic: the setup is one-sided, at least half the players are الدمازين and the village wins in round 1,
            the same group has 3 round-1 village wins within 5 games, or two players are on the same phone.
          </p>
          <p>
            <bdi>الحلة</bdi>: the village wins 7 of 10 games in a row in one room on the first night, or two players are on
            the same phone. Friends who play well together can look the same, so check the votes before acting.
          </p>
          <p>Flagged games are only listed here: nobody is punished for them automatically.</p>
        </div>
      </details>
    </>
  );
}
