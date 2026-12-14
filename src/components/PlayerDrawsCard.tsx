"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import api from "@/lib/api";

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

// Store draws for one player: cards, خردة, progress per pack, stars, last draws, and a card grant.
export default function PlayerDrawsCard({ playerId }: { playerId: string }) {
  const [d, setD] = useState<PlayerDraws | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);
  const [card, setCard] = useState<Pack>("standard");
  const [count, setCount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/admin/players/${playerId}/draws`);
      setD(data.data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [playerId]);

  useEffect(() => {
    load();
    api
      .get("/admin/shop-items")
      .then(({ data }) =>
        setNames(Object.fromEntries((data.data.items as { itemId: string; name: string }[]).map((i) => [i.itemId, i.name]))),
      )
      .catch(() => {});
  }, [load]);

  const grant = async () => {
    const n = parseInt(count, 10);
    if (!n) return setMsg("Enter a number, negative to take cards.");
    setSaving(true);
    setMsg("");
    try {
      await api.post(`/admin/players/${playerId}/draw-cards`, { card, count: n, reason: reason.trim() });
      setCount("");
      setReason("");
      setMsg(`${n > 0 ? "Gave" : "Took"} ${Math.abs(n)} ${CARD[card]}.`);
      load();
    } catch {
      setMsg("Failed. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const stars = d ? Object.entries(d.stars).filter(([, n]) => n > 0) : [];

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="text-base">Store Draws</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {failed ? (
          <p className="text-sm text-muted-foreground">Draws didn&apos;t load (the server may not have draws yet).</p>
        ) : !d ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {(["standard", "beginner"] as Pack[]).map((p) => (
                <div key={p} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{CARD[p]}</p>
                  <p className="text-2xl font-bold">{d.cards[p]}</p>
                </div>
              ))}
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">خردة</p>
                <p className="text-2xl font-bold">{d.scrap}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Draws (all time)</p>
                <p className="text-2xl font-bold">{d.totalDraws}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border p-3 space-y-1">
                <p>
                  <span className="text-muted-foreground">Permanent: </span>
                  {d.pity.standard}/{d.hard.standard} toward the guaranteed legendary
                </p>
                <p>
                  <span className="text-muted-foreground">Starter: </span>
                  {d.beginnerDone} draws, {d.pity.beginner}/{d.hard.beginner} toward the guaranteed legendary
                  {" · "}first 10-coin draw {d.firstCoinUsed ? "used" : "not used"}
                </p>
                <p>
                  <span className="text-muted-foreground">Old welcome gift: </span>
                  {d.giftClaimed ? "claimed" : "not claimed"}
                  <span className="text-muted-foreground"> · Starter gift: </span>
                  {d.starterGiftClaimed ? "claimed" : "not claimed"}
                  <span className="text-muted-foreground"> · دكان الخرد this month: </span>
                  {d.shopBoughtThisMonth}/5
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground mb-1.5">Stars (extra legendary copies, shown to everyone)</p>
                {stars.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {stars.map(([id, n]) => (
                      <Badge key={id} variant="outline">
                        {names[id] || id} ★{n}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">None</p>
                )}
              </div>
            </div>

            <div className="rounded-lg border p-3">
              <p className="text-sm font-medium mb-2">Give or take cards</p>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={card} onValueChange={(v) => setCard(v as Pack)}>
                  <SelectTrigger className="h-9 w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">{CARD.standard}</SelectItem>
                    <SelectItem value="beginner">{CARD.beginner}</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  className="h-9 w-[110px]"
                  placeholder="e.g. 10"
                  value={count}
                  onChange={(e) => setCount(e.target.value)}
                />
                <Input
                  className="h-9 flex-1 min-w-[180px]"
                  placeholder="Reason (shown in the coin history)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <Button size="sm" onClick={grant} disabled={saving}>
                  {saving ? "Saving…" : "Apply"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 min-h-4">{msg || "Negative numbers take cards; the count never goes below 0."}</p>
            </div>

            {d.recent.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Last draws</p>
                <div className="flex flex-wrap gap-1.5">
                  {d.recent.map((r, i) => (
                    <span key={i} className="rounded-md border px-2 py-1 text-xs" title={`${PACK[r.banner]} · ${new Date(r.createdAt).toLocaleString()}`}>
                      <span className={RARITY_TEXT[r.rarity]}>{names[r.itemId] || r.itemId}</span>
                      <span className="text-muted-foreground">
                        {r.newItem ? " · new" : r.star ? ` · ★${r.star}` : ` · +${r.scrap} خردة`}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
