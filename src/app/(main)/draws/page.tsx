"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import StatsCard from "@/components/StatsCard";
import ErrorState from "@/components/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Coins, Gift, Sparkles, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "@/lib/api";

type Rarity = "legendary" | "rare" | "common";

interface DrawStats {
  days: number;
  allTimeDraws: number;
  draws: number;
  players: number;
  coinsSpent: number;
  coinsEarned: number;
  giftsClaimed: number;
  scrapShopThisMonth: { cards: number; players: number };
  perDay: { day: string; draws: number; players: number }[];
  banners: {
    key: "standard" | "beginner";
    draws: number;
    counts: Record<Rarity, number>;
    legendaryRate: number;
    expectedLegendaryRate: number;
    rareOrBetterRate: number;
  }[];
  topItems: { itemId: string; n: number; rarity: Rarity }[];
}

const PERIODS = [7, 14, 30, 90];
const PACK = { standard: "الباقة الدائمة (permanent)", beginner: "باقة البداية (starter)" };
const RARITY_TEXT: Record<Rarity, string> = {
  legendary: "text-amber-600 dark:text-amber-300",
  rare: "text-violet-600 dark:text-violet-300",
  common: "text-muted-foreground",
};
const pct = (x: number) => (x * 100).toFixed(1) + "%";
// Below this many draws the observed rate is mostly noise.
const MIN_SAMPLE = 300;

export default function DrawsPage() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState<DrawStats | null>(null);
  const [error, setError] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});

  const [reload, setReload] = useState(0);
  const fetchData = useCallback(() => setReload((n) => n + 1), []);

  // A late answer for an old period is ignored.
  useEffect(() => {
    let stale = false;
    api
      .get(`/admin/draw-stats?days=${days}`)
      .then(({ data: res }) => {
        if (stale) return;
        setData(res.data);
        setError(false);
      })
      .catch(() => !stale && setError(true));
    return () => {
      stale = true;
    };
  }, [days, reload]);
  useEffect(() => {
    api
      .get("/admin/shop-items")
      .then(({ data: r }) =>
        setNames(Object.fromEntries((r.data.items as { itemId: string; name: string }[]).map((i) => [i.itemId, i.name]))),
      )
      .catch(() => {});
  }, []);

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

  const sink = data && data.coinsEarned > 0 ? data.coinsSpent / data.coinsEarned : 0;

  return (
    <>
      <PageHeader title="Draws" description="The store packs: how much they're used, what they cost players, and whether the odds hold." actions={picker} />

      {error ? (
        <ErrorState title="Failed to load draw stats (the server may not have draws yet)" onRetry={fetchData} />
      ) : !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatsCard key={i} label="" value="" icon={null} loading />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              label={`Draws (${days}d)`}
              value={data.draws.toLocaleString()}
              hint={`${data.allTimeDraws.toLocaleString()} all time`}
              icon={<Sparkles />}
              tone="amber"
            />
            <StatsCard label={`Players who drew (${days}d)`} value={data.players.toLocaleString()} icon={<Users />} tone="sky" />
            <StatsCard
              label={`Coins spent on draws (${days}d)`}
              value={data.coinsSpent.toLocaleString()}
              hint={`${pct(sink)} of the ${data.coinsEarned.toLocaleString()} coins players earned`}
              icon={<Coins />}
              tone="orange"
            />
            <StatsCard
              label="Welcome gifts claimed"
              value={data.giftsClaimed.toLocaleString()}
              hint={`دكان الخرد this month: ${data.scrapShopThisMonth.cards} cards, ${data.scrapShopThisMonth.players} players`}
              icon={<Gift />}
              tone="emerald"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Do the odds hold?</CardTitle>
              <p className="text-sm text-muted-foreground">
                Legendary share of all draws in each pack, against what the guarantees should give on average. A big gap
                over hundreds of draws means something is wrong.
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              {data.banners.map((b) => {
                const scale = Math.max(b.legendaryRate, b.expectedLegendaryRate, 0.0001) * 1.25;
                return (
                  <div key={b.key}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                      <span className="font-medium">{PACK[b.key]}</span>
                      <span className="text-xs text-muted-foreground">
                        {b.draws.toLocaleString()} draws · {b.counts.legendary} legendary · {b.counts.rare} rare ·{" "}
                        {b.counts.common} common
                      </span>
                    </div>
                    {[
                      { label: "Actual", v: b.legendaryRate, cls: "bg-amber-500" },
                      { label: "Expected", v: b.expectedLegendaryRate, cls: "bg-amber-500/35" },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center gap-3 text-sm mb-1.5">
                        <span className="w-20 text-muted-foreground">{row.label}</span>
                        <div className="flex-1 h-3 rounded bg-muted overflow-hidden">
                          <div className={cn("h-full rounded", row.cls)} style={{ width: `${(row.v / scale) * 100}%` }} />
                        </div>
                        <span className="w-14 text-right tabular-nums">{pct(row.v)}</span>
                      </div>
                    ))}
                    {b.draws < MIN_SAMPLE && (
                      <p className="text-xs text-muted-foreground">Too few draws yet to judge ({MIN_SAMPLE}+ needed).</p>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Draws per day</CardTitle>
            </CardHeader>
            <CardContent>
              {data.perDay.length ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.perDay}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} stroke="var(--color-border)" />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} stroke="var(--color-border)" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--color-card)",
                          border: "1px solid var(--color-border)",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="draws" name="Draws" fill="#F59E0B" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="players" name="Players" fill="#0EA5E9" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-8 text-center">No draws in this period.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Most drawn items ({days}d)</CardTitle>
            </CardHeader>
            <CardContent>
              {data.topItems.length ? (
                <div className="space-y-1.5">
                  {data.topItems.map((it) => (
                    <div key={it.itemId} className="flex items-center gap-3 text-sm">
                      <span className={cn("w-44 truncate font-medium", RARITY_TEXT[it.rarity])}>{names[it.itemId] || it.itemId}</span>
                      <div className="flex-1 h-2.5 rounded bg-muted overflow-hidden">
                        <div className="h-full rounded bg-foreground/30" style={{ width: `${(it.n / data.topItems[0].n) * 100}%` }} />
                      </div>
                      <span className="w-10 text-right tabular-nums">{it.n}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-6 text-center">No draws in this period.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
