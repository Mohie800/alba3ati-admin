"use client";

import { CalendarClock, Users } from "lucide-react";
import List, { CardRow, type Column } from "@/components/List";
import Panel from "@/components/Panel";
import PlayerLink, { type UserRef } from "@/components/PlayerLink";
import SettingsForm, { NumberField, SwitchRow } from "@/components/SettingsForm";
import StatsCard from "@/components/StatsCard";
import Status from "@/components/Status";
import { Skeleton } from "@/components/ui/skeleton";
import { count, fmtDate, num } from "@/lib/format";
import { saveSettings, useSettings } from "@/lib/settings";
import { useList } from "@/lib/useList";
import { useListParams } from "@/lib/useListParams";

interface Winner {
  rank: number;
  user: UserRef;
  wins: number;
  games: number;
  coins: number;
  paid: boolean;
}

interface Result {
  _id: string;
  week: string;
  winners: Winner[];
}

interface Raw {
  week: string;
  endsAt: string;
  players: number;
  current: { rank: number; user: { _id: string; name: string }; wins: number; games: number }[];
  pagination: { total: number; totalPages: number };
}

const DAY = 86400000;
// "2026-12-26" is a calendar day, so read it as local midnight
const weekDates = (week: string) => {
  const start = new Date(`${week}T00:00:00`).getTime();
  return `${fmtDate(start)} – ${fmtDate(start + 6 * DAY)}`;
};
const endsIn = (iso: string) => {
  const hours = Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 3600000));
  return hours > 48 ? count(Math.ceil(hours / 24), "day") : count(hours, "hour");
};

const WinnerCell = ({ w }: { w?: Winner }) =>
  w ? (
    <span className="flex flex-wrap items-center gap-x-2">
      <PlayerLink user={w.user} />
      <span className="text-xs text-muted-foreground tabular-nums">
        {count(w.wins, "win")} · {count(w.coins, "coin")}
      </span>
      {!w.paid && <Status tone="amber">Not paid</Status>}
    </span>
  ) : (
    "–"
  );

const winner = (r: Result, rank: number) => r.winners.find((w) => w.rank === rank);
const columns: Column<Result>[] = [
  { key: "week", label: "Week", render: (r) => weekDates(r.week) },
  ...["1st", "2nd", "3rd"].map((label, i) => ({ key: label, label, render: (r: Result) => <WinnerCell w={winner(r, i + 1)} /> })),
];

export default function WeeklyPage() {
  const { params, set } = useListParams({ page: "1" });
  const list = useList<Result>("/admin/weekly-leaderboard", "results", params, { limit: 10, every: 60000 });
  const raw = list.raw as Raw | undefined;
  const { data: settings, error: noSettings } = useSettings();
  const w = settings?.weeklyLeaderboard;

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:max-w-xl">
        <StatsCard label="Players this week" value={num(raw?.players)} icon={<Users />} tone="sky" loading={!raw} />
        <StatsCard label="Week ends in" value={raw ? endsIn(raw.endsAt) : ""} icon={<CalendarClock />} tone="amber" loading={!raw} />
      </div>

      <SettingsForm
        id="weekly"
        title="Rewards"
        summary={w ? (w.enabled ? `${num(w.firstReward)} · ${num(w.secondReward)} · ${num(w.thirdReward)} coins` : "Off") : noSettings ? "Could not load" : "…"}
        description="Most wins from Saturday to Friday, Khartoum time. The top 3 are paid by themselves when the week ends; on a tie, fewer games played wins."
        values={w && { enabled: w.enabled, firstReward: w.firstReward, secondReward: w.secondReward, thirdReward: w.thirdReward }}
        onSave={(weeklyLeaderboard) => saveSettings({ weeklyLeaderboard })}
      >
        {(v, set) => (
          <>
            <SwitchRow label="Pay the top 3" checked={v.enabled} onChange={(enabled) => set({ enabled })} />
            <div className="grid grid-cols-3 gap-3">
              <NumberField label="1st" hint="Coins" value={v.firstReward} onChange={(firstReward) => set({ firstReward })} />
              <NumberField label="2nd" hint="Coins" value={v.secondReward} onChange={(secondReward) => set({ secondReward })} />
              <NumberField label="3rd" hint="Coins" value={v.thirdReward} onChange={(thirdReward) => set({ thirdReward })} />
            </div>
          </>
        )}
      </SettingsForm>

      <Panel title="This week" flush>
        <ol className="divide-y text-sm">
          {raw?.current.map((r) => (
            <li key={r.user._id} className="flex min-h-12 items-center gap-3 px-4">
              <span className="w-5 text-muted-foreground tabular-nums">{r.rank}</span>
              <PlayerLink user={r.user} className="min-w-0 flex-1 truncate" />
              <span className="text-xs text-muted-foreground tabular-nums">{count(r.games, "game")}</span>
              <span className="w-16 text-right font-medium tabular-nums">{count(r.wins, "win")}</span>
            </li>
          ))}
          {!raw &&
            !list.error &&
            Array.from({ length: 10 }, (_, i) => (
              <li key={i} className="flex min-h-12 items-center px-4">
                <Skeleton className="h-4 w-full" />
              </li>
            ))}
          {raw?.current.length === 0 && <li className="p-4 text-muted-foreground">No wins yet this week.</li>}
        </ol>
      </Panel>

      <h2 className="mt-6 text-sm font-semibold">Past winners</h2>
      <List
        list={list}
        columns={columns}
        card={(r) => (
          <CardRow title={weekDates(r.week)}>
            <ol className="mt-1 space-y-1 text-[length:var(--text-meta)]">
              {[1, 2, 3].map((rank) => (
                <li key={rank} className="flex gap-2">
                  <span className="w-4 text-muted-foreground tabular-nums">{rank}</span>
                  <WinnerCell w={winner(r, rank)} />
                </li>
              ))}
            </ol>
          </CardRow>
        )}
        noun={["week", "weeks"]}
        empty="No finished weeks yet"
        onPage={(p) => set({ page: String(p) })}
      />
    </>
  );
}
