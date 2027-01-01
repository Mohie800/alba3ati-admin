"use client";

import { useState } from "react";
import { confirmAction } from "@/components/Confirm";
import { CardRow } from "@/components/List";
import Panel from "@/components/Panel";
import PlayerLink from "@/components/PlayerLink";
import Time from "@/components/Time";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { reloadAttention } from "@/lib/attention";
import { useCached } from "@/lib/cache";
import { count, num } from "@/lib/format";
import { modeName } from "@/lib/games";

interface Account {
  _id: string;
  name: string;
  authProvider: string;
  createdAt: string;
  coins: number;
  gamesPlayed: number;
}

interface FrozenGame {
  _id: string;
  roomId: string;
  mode: string;
  seconds: number;
  players: number;
  frozenAt: string;
  accounts: Account[];
}

/** Accounts the speed check stopped, waiting for a ban or a release */
export default function FrozenAccounts() {
  const { data, error, refresh } = useCached("frozen", async () => (await api.get("/admin/frozen")).data.data.games as FrozenGame[], {
    every: 60000,
  });
  const [busy, setBusy] = useState(false);

  const resolve = async (accounts: Account[], action: "ban" | "release") => {
    const who = accounts.length === 1 ? <bdi>{accounts[0].name}</bdi> : count(accounts.length, "account");
    const ok = await confirmAction(
      action === "ban"
        ? { title: <>Ban {who}?</>, body: "They stay out for good, on every phone they have used.", confirm: "Ban", destructive: true }
        : { title: <>Release {who}?</>, body: "They will be able to play again.", confirm: "Release" },
    );
    if (!ok) return;
    setBusy(true);
    try {
      await api.put("/admin/frozen", { users: accounts.map((a) => a._id), action });
      saved(`${count(accounts.length, "account")} ${action === "ban" ? "banned" : "released"}`);
      reloadAttention();
      await refresh();
    } catch {
      /* shown as a toast */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Frozen accounts" className="scroll-mt-20" flush>
      <div id="frozen">
        {!data ? (
          <div className="p-4">{error ? <p className="text-sm text-muted-foreground">Could not load frozen accounts.</p> : <Skeleton className="h-5" />}</div>
        ) : data.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">None. Accounts that finish a match faster than people can are stopped and listed here.</p>
        ) : (
          <ul className="divide-y">
            {data.map((g) => (
              <li key={g._id} className="px-4 py-3">
                <CardRow
                  title={
                    <>
                      Room <span className="font-mono">{g.roomId}</span>
                    </>
                  }
                  badge={<span className="font-semibold text-red-600 dark:text-red-400">{g.seconds} seconds</span>}
                  detail={
                    <>
                      <bdi>{modeName(g.mode)}</bdi>, {count(g.players, "player")}
                    </>
                  }
                  side={<Time value={g.frozenAt} />}
                />
                <details className="mt-1 text-sm">
                  <summary className="flex h-11 cursor-pointer items-center text-muted-foreground md:h-8">{count(g.accounts.length, "account")}</summary>
                  <ul className="divide-y border-t">
                    {g.accounts.map((a) => (
                      <li key={a._id} className="flex min-h-12 items-center justify-between gap-3 py-1.5">
                        <span className="min-w-0">
                          <PlayerLink user={a} />
                          <span className="block text-xs text-muted-foreground tabular-nums">
                            {count(a.gamesPlayed, "game")}, {num(a.coins)} coins, joined <Time value={a.createdAt} />
                          </span>
                        </span>
                        <Button variant="outline" size="sm" disabled={busy} onClick={() => resolve([a], "release")}>
                          Release
                        </Button>
                      </li>
                    ))}
                  </ul>
                </details>
                <div className="mt-2 flex gap-2">
                  <Button variant="destructive" size="sm" disabled={busy} onClick={() => resolve(g.accounts, "ban")}>
                    Ban all
                  </Button>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => resolve(g.accounts, "release")}>
                    Release all
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
