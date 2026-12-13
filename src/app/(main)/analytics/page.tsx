"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import StatsCard from "@/components/StatsCard";
import ErrorState from "@/components/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Gamepad2, UserCheck, UserPlus, Users } from "lucide-react";
import api from "@/lib/api";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DailyEntry {
  date: string;
  newUsers: number;
  gamesPlayed: number;
  rematchGames: number;
  activeUsers: number;
  appUsers: number;
  hellaGames: number;
  classicGames: number;
  hellaPlayers: number;
  classicPlayers: number;
}

interface ModeTotals {
  games: number;
  players: number;
  unique: number;
}

interface DailyStats {
  timezone: string;
  totals: {
    gamesPlayed: number;
    rematchGames: number;
    rematchShare: number;
    modes: { since: string | null; hella: ModeTotals; classic: ModeTotals };
    appTrackedSince: string | null;
  };
  daily: DailyEntry[];
  hourly: { hour: string; online: number; inGame: number }[];
}

interface WeekNumbers {
  activePerDay: number;
  gamesPerDay: number;
  newUsers: number;
  newPlayedShare: number | null;
}

interface Growth {
  today: string;
  appTrackedSince: string | null;
  compare: { current: WeekNumbers; previous: WeekNumbers };
  funnel: { signedUp: number; openedAgain: number; firstGame: number; day7: number; day7Eligible: number };
  cohorts: { week: string; newUsers: number; firstGame: number | null; day1: number | null; day7: number | null }[];
  economy: { week: string; earned: { games: number; ads: number; prizes: number }; spent: { draws: number; shop: number } }[];
}

const PERIODS = [7, 14, 30, 90];
const HELLA = "#F59E0B";
const CLASSIC = "#0EA5E9";
const TOOLTIP = {
  backgroundColor: "var(--color-card)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  fontSize: 12,
} as const;
const AXIS = { fontSize: 11, fill: "var(--color-muted-foreground)" };
const GRID = "var(--color-border)";

const shortDate = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en", { month: "short", day: "numeric" });
// Change against last week, as a percentage (or points for shares).
const change = (cur: number | null, prev: number | null, points = false) => {
  if (cur == null || prev == null) return undefined;
  if (points) return { value: Math.round((cur - prev) * 10) / 10, label: "pts vs last week" };
  if (!prev) return undefined;
  return { value: Math.round(((cur - prev) / prev) * 100), label: "% vs last week" };
};

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [daily, setDaily] = useState<DailyStats | null>(null);
  const [growth, setGrowth] = useState<Growth | null>(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const retry = useCallback(() => setReload((n) => n + 1), []);

  // A late answer for an old period is ignored.
  useEffect(() => {
    let stale = false;
    Promise.all([api.get(`/admin/daily-stats?days=${days}`), api.get(`/admin/analytics/growth?days=${days}`)])
      .then(([d, g]) => {
        if (stale) return;
        setDaily(d.data.data);
        setGrowth(g.data.data);
        setError(false);
      })
      .catch(() => !stale && setError(true));
    return () => {
      stale = true;
    };
  }, [days, reload]);

  const picker = (
    <div className="flex gap-0.5 bg-muted rounded-lg p-0.5">
      {PERIODS.map((p) => (
        <button
          key={p}
          onClick={() => setDays(p)}
          className={cn(
            "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
            days === p ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {p}D
        </button>
      ))}
    </div>
  );

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Is the game growing, what do players play, do new players stay, and where do coins go."
        actions={picker}
      />
      {error ? (
        <ErrorState title="Failed to load analytics" onRetry={retry} />
      ) : !daily || !growth ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <StatsCard key={i} label="" value="" icon={null} loading />
            ))}
          </div>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-72 w-full" />
            </CardContent>
          </Card>
        </div>
      ) : (
        <Body daily={daily} growth={growth} />
      )}
    </>
  );
}

function Body({ daily, growth }: { daily: DailyStats; growth: Growth }) {
  const { current: cur, previous: prev } = growth.compare;
  const activeRows = daily.daily.map((d) => {
    const total = Math.max(d.appUsers, d.activeUsers);
    return { label: shortDate(d.date), total, played: d.activeUsers, onlyOpened: Math.max(0, total - d.activeUsers), newUsers: d.newUsers };
  });
  const modeSince = daily.totals.modes.since;
  const modeRows = daily.daily
    .filter((d) => modeSince && d.date >= modeSince)
    .map((d) => ({ label: shortDate(d.date), hella: d.hellaGames, classic: d.classicGames }));
  const { hella, classic } = daily.totals.modes;
  const modeGames = hella.games + classic.games;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="Active players per day (7d avg)"
          value={cur.activePerDay.toLocaleString()}
          trend={change(cur.activePerDay, prev.activePerDay)}
          icon={<Users />}
          tone="emerald"
        />
        <StatsCard
          label="Games per day (7d avg)"
          value={cur.gamesPerDay.toLocaleString()}
          trend={change(cur.gamesPerDay, prev.gamesPerDay)}
          icon={<Gamepad2 />}
          tone="indigo"
        />
        <StatsCard
          label="New users (7 days)"
          value={cur.newUsers.toLocaleString()}
          trend={change(cur.newUsers, prev.newUsers)}
          icon={<UserPlus />}
          tone="sky"
        />
        <StatsCard
          label="New users who played (7d)"
          value={cur.newPlayedShare == null ? "—" : `${cur.newPlayedShare}%`}
          trend={change(cur.newPlayedShare, prev.newPlayedShare, true)}
          icon={<UserCheck />}
          tone="amber"
        />
      </div>
      <p className="text-xs text-muted-foreground -mt-3">
        Cards compare the last 7 full days with the 7 before; games include rematches; &quot;played&quot; = finished a game within 7 days of signing up. Days are in {daily.timezone} time.
        {growth.appTrackedSince && ` "Opened the app" is recorded from ${shortDate(growth.appTrackedSince)}.`}
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Active players per day</CardTitle>
          <p className="text-sm text-muted-foreground">
            Everyone who opened the app that day (the number on top). The bright part finished at least one game; the line is new
            users.
          </p>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={activeRows} margin={{ top: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="label" tick={AXIS} stroke={GRID} />
                <YAxis allowDecimals={false} tick={AXIS} stroke={GRID} />
                <Tooltip contentStyle={TOOLTIP} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="played" stackId="a" fill="#22C55E" name="Finished a game" />
                <Bar dataKey="onlyOpened" stackId="a" fill="#166534" name="Only opened the app" radius={[3, 3, 0, 0]}>
                  <LabelList dataKey="total" position="top" style={{ fontSize: 11, fontWeight: 600, fill: "var(--color-foreground)" }} />
                </Bar>
                <Line type="monotone" dataKey="newUsers" stroke="#E4E4E7" strokeWidth={2} dot={{ r: 2.5 }} name="New users" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Games per day, by mode</CardTitle>
            <p className="text-sm text-muted-foreground">
              Every finished game counts, each rematch as its own game ({daily.totals.rematchShare}% of games in this period were
              rematches).
            </p>
          </CardHeader>
          <CardContent>
            {modeRows.length ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={modeRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                    <XAxis dataKey="label" tick={AXIS} stroke={GRID} />
                    <YAxis allowDecimals={false} tick={AXIS} stroke={GRID} />
                    <Tooltip contentStyle={TOOLTIP} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="hella" stackId="m" fill={HELLA} name="الحلة" />
                    <Bar dataKey="classic" stackId="m" fill={CLASSIC} name="Classic" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-10 text-center">
                The mode is recorded from the next backend release; this fills in from then.
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Share of games</CardTitle>
            <p className="text-sm text-muted-foreground">{modeSince ? `Since ${shortDate(modeSince)}, in this period.` : "No mode data yet."}</p>
          </CardHeader>
          <CardContent>
            {modeGames > 0 && (
              <>
                <p className="text-3xl font-bold">
                  {Math.round((hella.games / modeGames) * 100)}%{" "}
                  <span className="text-sm font-medium text-muted-foreground">of games are الحلة</span>
                </p>
                <div className="flex h-3 rounded-full overflow-hidden my-3">
                  <span style={{ width: `${(hella.games / modeGames) * 100}%`, background: HELLA }} />
                  <span style={{ width: `${(classic.games / modeGames) * 100}%`, background: CLASSIC }} />
                </div>
              </>
            )}
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground text-left">
                  <th className="font-medium py-1.5"></th>
                  <th className="font-medium py-1.5">Games</th>
                  <th className="font-medium py-1.5">Players</th>
                  <th className="font-medium py-1.5">Avg per game</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["الحلة", hella],
                    ["Classic", classic],
                  ] as const
                ).map(([name, m]) => (
                  <tr key={name} className="border-t">
                    <td className="py-2">{name}</td>
                    <td className="py-2 tabular-nums">{m.games}</td>
                    <td className="py-2 tabular-nums">{m.unique}</td>
                    <td className="py-2 tabular-nums">{m.games ? (m.players / m.games).toFixed(1) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Funnel f={growth.funnel} />
        <Cohorts rows={growth.cohorts} />
      </div>

      <Economy weeks={growth.economy} />

      <Card>
        <CardHeader>
          <CardTitle>Busiest hours ({daily.timezone})</CardTitle>
          <p className="text-sm text-muted-foreground">Most players online in each hour. Quiet hours are the safe time to deploy.</p>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily.hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="hour" tick={AXIS} stroke={GRID} tickFormatter={(h) => `${h}:00`} />
                <YAxis allowDecimals={false} tick={AXIS} stroke={GRID} />
                <Tooltip contentStyle={TOOLTIP} labelFormatter={(h) => `${h}:00 – ${h}:59`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="online" fill="#E67E22" name="Online" radius={[3, 3, 0, 0]} />
                <Bar dataKey="inGame" fill="#C0392B" name="In games" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Funnel({ f }: { f: Growth["funnel"] }) {
  const steps = [
    { label: "Signed up", sub: "in this period", n: f.signedUp, of: f.signedUp },
    { label: "Opened the app again", sub: "any later day", n: f.openedAgain, of: f.signedUp },
    { label: "Finished a first game", sub: "within 7 days", n: f.firstGame, of: f.signedUp },
    { label: "Came back on day 7", sub: `of ${f.day7Eligible} old enough`, n: f.day7, of: f.day7Eligible },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>New players</CardTitle>
        <p className="text-sm text-muted-foreground">
          Of everyone who signed up in the period: how many came back and how many finished a game. The biggest drop is where to act.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {steps.map((s) => {
          const share = s.of ? s.n / s.of : 0;
          return (
            <div key={s.label} className="grid grid-cols-[150px_minmax(0,1fr)_60px] items-center gap-3">
              <div className="text-sm">
                {s.label}
                <span className="block text-xs text-muted-foreground">{s.sub}</span>
              </div>
              <div className="h-7 rounded-md bg-muted overflow-hidden">
                <div className="h-full rounded-md bg-violet-500" style={{ width: `${share * 100}%` }} />
              </div>
              <div className="text-right">
                <span className="font-semibold tabular-nums">{s.n.toLocaleString()}</span>
                <span className="block text-xs text-muted-foreground">{s.of ? Math.round(share * 100) : 0}%</span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function Rate({ v }: { v: number | null }) {
  if (v == null) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-block rounded px-1.5 py-0.5 font-semibold tabular-nums" style={{ background: `rgba(139,92,246,${0.12 + v / 120})` }}>
      {v}%
    </span>
  );
}

function Cohorts({ rows }: { rows: Growth["cohorts"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Return by sign-up week</CardTitle>
        <p className="text-sm text-muted-foreground">
          Weeks run Saturday to Friday. Day 1 = opened the app the day after signing up; day 7 = seven days after. A dash means
          it&apos;s too soon to tell.
        </p>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm min-w-[360px]">
          <thead>
            <tr className="text-muted-foreground text-left">
              <th className="font-medium py-1.5">Week of</th>
              <th className="font-medium py-1.5">New</th>
              <th className="font-medium py-1.5">1st game</th>
              <th className="font-medium py-1.5">Day 1</th>
              <th className="font-medium py-1.5">Day 7</th>
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((r) => (
              <tr key={r.week} className="border-t">
                <td className="py-2">{shortDate(r.week)}</td>
                <td className="py-2 tabular-nums">{r.newUsers}</td>
                <td className="py-2">
                  <Rate v={r.firstGame} />
                </td>
                <td className="py-2">
                  <Rate v={r.day1} />
                </td>
                <td className="py-2">
                  <Rate v={r.day7} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

const EARN = [
  { key: "games", label: "Games", color: "#166534" },
  { key: "ads", label: "Ads", color: "#22C55E" },
  { key: "prizes", label: "Weekly prizes + referrals", color: "#86EFAC" },
] as const;
const SPEND = [
  { key: "draws", label: "Draws", color: "#F97316" },
  { key: "shop", label: "Shop + roles", color: "#FDBA74" },
] as const;

function Economy({ weeks }: { weeks: Growth["economy"] }) {
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...weeks.map((w) => Math.max(sum(w.earned), sum(w.spent))));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Coin economy, per week</CardTitle>
        <p className="text-sm text-muted-foreground">
          Coins players earned against coins they spent. If earning runs far ahead of spending, coins pile up and the store loses its
          pull. Net = coins left in players&apos; pockets that week.
        </p>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mb-3">
          {[...EARN, ...SPEND].map((c) => (
            <span key={c.key} className="inline-flex items-center gap-1.5">
              <i className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: c.color }} />
              {c.label}
            </span>
          ))}
        </div>
        {weeks.length ? (
          <div className="space-y-2">
            <div className="grid grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)_72px] gap-2 text-xs text-muted-foreground">
              <span />
              <span className="text-right">Earned</span>
              <span>Spent</span>
              <span className="text-right">Net</span>
            </div>
            {weeks.map((w) => {
              const net = sum(w.earned) - sum(w.spent);
              return (
                <div key={w.week} className="grid grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)_72px] items-center gap-2 text-xs">
                  <span className="text-muted-foreground">{shortDate(w.week)}</span>
                  <div className="flex justify-end h-5" title={`Earned ${sum(w.earned).toLocaleString()}`}>
                    {[...EARN].reverse().map((c) => (
                      <span key={c.key} style={{ width: `${(w.earned[c.key] / max) * 100}%`, background: c.color }} />
                    ))}
                  </div>
                  <div className="flex h-5" title={`Spent ${sum(w.spent).toLocaleString()}`}>
                    {SPEND.map((c) => (
                      <span key={c.key} style={{ width: `${(w.spent[c.key] / max) * 100}%`, background: c.color }} />
                    ))}
                  </div>
                  <span className={cn("text-right font-semibold tabular-nums", net >= 0 ? "text-emerald-500" : "text-rose-500")}>
                    {net >= 0 ? "+" : "−"}
                    {Math.abs(net).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-6 text-center">No coin activity in these weeks.</p>
        )}
      </CardContent>
    </Card>
  );
}
