"use client";

import { useState } from "react";
import Field from "@/components/Field";
import Panel from "@/components/Panel";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { fmtDateTime } from "@/lib/format";

type Pack = "standard" | "beginner";

interface PlayerDraws {
  cards: Record<Pack, number>;
  scrap: number;
  pity: Record<Pack, number>;
  hard: Record<Pack, number>;
  beginnerDone: number;
  firstCoinUsed: boolean;
  giftClaimed: boolean;
  starterGiftClaimed?: boolean;
  shopBoughtThisMonth: number;
  stars: Record<string, number>;
  totalDraws: number;
  recent: { banner: Pack; itemId: string; rarity: string; newItem: boolean; star: number; scrap: number; createdAt: string }[];
}

const PACK: Record<Pack, string> = { standard: "Permanent", beginner: "Starter" };
const CARD: Record<Pack, string> = { standard: "كرت دائم", beginner: "كرت بداية" };
const RARITY_TEXT: Record<string, string> = {
  legendary: "text-amber-600 dark:text-amber-300",
  rare: "text-violet-600 dark:text-violet-300",
  common: "text-muted-foreground",
};

/** Store draws of one player: cards, scrap, progress, stars, last draws, and giving cards */
export default function PlayerDrawsCard({ playerId, onChange }: { playerId: string; onChange: () => void }) {
  const { data: d, error, refresh } = useCached(`player:${playerId}:draws`, async () => {
    const { data } = await api.get(`/admin/players/${playerId}/draws`);
    return data.data as PlayerDraws;
  });
  const { data: shop } = useCached("shop-items", async () => {
    const { data } = await api.get("/admin/shop-items");
    return data.data as { items: { itemId: string; type: string; name: string; rarity: string }[] };
  });
  const [card, setCard] = useState<Pack>("standard");
  const [count, setCount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const n = Math.trunc(Number(count));
  const nameOf = (id: string) => shop?.items.find((i) => i.itemId === id)?.name || id;

  const grant = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/admin/players/${playerId}/draw-cards`, { card, count: n, reason: reason.trim() });
      const done = (data.data.count as number | undefined) ?? n;
      saved(`${done > 0 ? "Gave" : "Took"} ${Math.abs(done)} ${CARD[card]}`);
      setCount("");
      setReason("");
      refresh();
      onChange();
    } catch {
      /* shown as a toast */
    } finally {
      setBusy(false);
    }
  };

  if (!d) {
    return (
      <Panel title="Store draws">
        {error ? <p className="text-sm text-muted-foreground">Could not load the draws.</p> : <Skeleton className="h-48" />}
      </Panel>
    );
  }
  const stars = Object.entries(d.stars).filter(([, v]) => v > 0);
  const facts: [string, React.ReactNode][] = [
    ["Permanent pack", `${d.pity.standard} of ${d.hard.standard} to the sure legendary`],
    ["Starter pack", `${d.beginnerDone} draws, ${d.pity.beginner} of ${d.hard.beginner} to the sure legendary`],
    ["First 10-coin draw", d.firstCoinUsed ? "Used" : "Not used"],
    ["Starter gift", d.starterGiftClaimed ? "Claimed" : "Not claimed"],
    ["Old welcome gift", d.giftClaimed ? "Claimed" : "Not claimed"],
    ["دكان الخرد this month", `${d.shopBoughtThisMonth} of 5`],
  ];

  return (
    <>
      <Panel title="Store draws">
        <dl className="grid grid-cols-4 gap-2 text-center">
          {[
            [CARD.standard, d.cards.standard],
            [CARD.beginner, d.cards.beginner],
            ["خردة", d.scrap],
            ["All draws", d.totalDraws],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <dl className="mt-4 divide-y border-t text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right">{value}</dd>
            </div>
          ))}
        </dl>
        {stars.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {stars.map(([id, v]) => (
              <Badge key={id} variant="outline">
                <bdi>{nameOf(id)}</bdi> ★{v}
              </Badge>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Give or take cards">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[10rem_8rem_1fr_auto] md:items-end">
          <Field label="Card">
            <Select value={card} onValueChange={(v) => setCard(v as Pack)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">{CARD.standard}</SelectItem>
                <SelectItem value="beginner">{CARD.beginner}</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Number">
            <Input type="number" step={1} placeholder="10 or -5" value={count} onChange={(e) => setCount(e.target.value)} />
          </Field>
          <div className="col-span-2 md:col-span-1">
            <Field label="Reason (optional)">
              <Input value={reason} onChange={(e) => setReason(e.target.value)} dir="auto" />
            </Field>
          </div>
          <Button onClick={grant} disabled={busy || !n} className="col-span-2 md:col-span-1">
            {busy ? "Saving…" : n < 0 ? "Take cards" : "Give cards"}
          </Button>
        </div>
      </Panel>
      {d.recent.length > 0 && (
        <Panel title="Last draws" flush>
          <ul className="divide-y text-sm">
            {d.recent.map((r, i) => (
              <li key={i} className="flex min-h-11 items-center justify-between gap-3 px-4 py-2">
                <span className="min-w-0">
                  <bdi className={RARITY_TEXT[r.rarity]}>{nameOf(r.itemId)}</bdi>
                  <span className="text-muted-foreground">{r.newItem ? " · new" : r.star ? ` · ★${r.star}` : ` · +${r.scrap} خردة`}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {PACK[r.banner]} · {fmtDateTime(r.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
