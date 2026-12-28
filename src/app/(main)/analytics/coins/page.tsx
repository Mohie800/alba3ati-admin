"use client";

import { useState } from "react";
import { Coins, TrendingDown, TrendingUp } from "lucide-react";
import ErrorState from "@/components/ErrorState";
import Panel from "@/components/Panel";
import PeriodPicker from "@/components/PeriodPicker";
import PlayerLink from "@/components/PlayerLink";
import StatsCard from "@/components/StatsCard";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { count, num } from "@/lib/format";
import { usePeriod } from "@/lib/period";
import { coinType } from "@/lib/player";
import Transactions, { Amount } from "./Transactions";

interface Breakdown {
  _id: string;
  totalAmount: number;
  count: number;
}

interface CoinStats {
  totalCoinsInCirculation: number;
  periodBreakdown: Breakdown[];
  todayBreakdown: Breakdown[];
}

interface TopPlayer {
  _id: string;
  name: string;
  coins: number;
  stats?: { gamesPlayed?: number };
}

const TOP = 5;
const total = (list: Breakdown[] | undefined, sign: 1 | -1) =>
  Math.abs((list ?? []).filter((b) => b.totalAmount * sign > 0).reduce((n, b) => n + b.totalAmount, 0));

const Types = ({ items }: { items?: Breakdown[] }) => (
  <ul className="min-h-60 divide-y text-sm">
    {items?.map((b) => (
      <li key={b._id} className="flex min-h-11 items-center justify-between gap-3 px-4">
        <span>
          {coinType(b._id)} <span className="text-xs text-muted-foreground tabular-nums">{count(b.count, "time")}</span>
        </span>
        <Amount value={b.totalAmount} />
      </li>
    ))}
    {!items && <li className="p-4"><Skeleton className="h-52" /></li>}
    {items?.length === 0 && <li className="p-4 text-muted-foreground">Nothing yet.</li>}
  </ul>
);

export default function CoinsPage() {
  const days = usePeriod();
  const [allTop, setAllTop] = useState(false);
  const { data, error, refresh } = useCached(`coins:${days}`, async () => {
    const res = await api.get(`/admin/coin-stats?days=${days}`);
    return res.data.data as CoinStats;
  }, { keep: true });
  const { data: top } = useCached("coins:top", async () => {
    const res = await api.get("/admin/top-players-coins?limit=50");
    return res.data.data.players as TopPlayer[];
  });

  return (
    <>
      <PeriodPicker />
      {error && !data ? (
        <ErrorState title="Could not load the coin numbers" onRetry={refresh} />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-3 gap-3">
            <StatsCard loading={!data} label="Held by players" value={num(data?.totalCoinsInCirculation)} hint="now" icon={<Coins />} tone="amber" />
            <StatsCard loading={!data} label="Earned" value={num(total(data?.periodBreakdown, 1))} hint={`${days} days`} icon={<TrendingUp />} tone="emerald" />
            <StatsCard loading={!data} label="Spent" value={num(total(data?.periodBreakdown, -1))} hint={`${days} days`} icon={<TrendingDown />} tone="rose" />
          </div>
          <div className="grid gap-x-4 lg:grid-cols-2">
            <Panel title={`Last ${days} days`} flush>
              <Types items={data?.periodBreakdown} />
            </Panel>
            <Panel title="Today" flush>
              <Types items={data?.todayBreakdown} />
            </Panel>
          </div>
          <Panel
            title="Players with the most coins"
            flush
            action={
              top && top.length > TOP ? (
                <button type="button" onClick={() => setAllTop((v) => !v)} className="h-11 text-sm text-muted-foreground hover:text-foreground">
                  {allTop ? "Show fewer" : `Show ${top.length}`}
                </button>
              ) : undefined
            }
          >
            <ol className="divide-y text-sm">
              {(allTop ? top : top?.slice(0, TOP))?.map((p, i) => (
                <li key={p._id} className="flex min-h-12 items-center gap-3 px-4">
                  <span className="w-5 text-muted-foreground tabular-nums">{i + 1}</span>
                  <PlayerLink user={p} className="min-w-0 flex-1 truncate" />
                  <span className="text-xs text-muted-foreground">{count(p.stats?.gamesPlayed ?? 0, "game")}</span>
                  <span className="font-medium tabular-nums">{num(p.coins)}</span>
                </li>
              ))}
              {!top && <li><Skeleton className="m-4 h-52" /></li>}
            </ol>
          </Panel>
        </>
      )}
      <h2 className="mt-6 mb-3 text-sm font-semibold">All coin changes</h2>
      <Transactions />
    </>
  );
}
