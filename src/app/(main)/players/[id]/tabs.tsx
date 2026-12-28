"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { confirmAction } from "@/components/Confirm";
import ErrorState from "@/components/ErrorState";
import List, { CardRow, type Column } from "@/components/List";
import Panel from "@/components/Panel";
import PlayerDrawsCard from "@/components/PlayerDrawsCard";
import PlayerLink from "@/components/PlayerLink";
import ReportHistory from "@/components/ReportHistory";
import Status from "@/components/Status";
import Time from "@/components/Time";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { count, fmtDate, fmtDateTime, num } from "@/lib/format";
import { OUTCOMES, modeName } from "@/lib/games";
import { coinType, type PlayerDetail, type Transaction } from "@/lib/player";
import type { PlayerHistory } from "@/lib/reports";
import { roleName } from "@/lib/roles";
import { useList } from "@/lib/useList";
import { cn } from "@/lib/utils";

const get = async <T,>(path: string) => (await api.get(path)).data.data as T;

interface Game {
  _id: string;
  roomId: string;
  gameNumber: number;
  mode: string;
  endedAt: string;
  player: { roleId: string | null; dealtRoleId: string | null; outcome: string; leftMidGame: boolean };
}

const Outcome = ({ g }: { g: Game }) => (
  <Status tone={g.player.outcome === "win" ? "green" : "grey"}>{OUTCOMES[g.player.outcome] ?? g.player.outcome}</Status>
);
const gameCard = (g: Game) => (
  <CardRow
    title={<bdi>{roleName(g.player.dealtRoleId || g.player.roleId)}</bdi>}
    badge={<Outcome g={g} />}
    detail={
      <>
        <bdi>{modeName(g.mode)}</bdi> · <span className="font-mono">{g.roomId}</span> game {g.gameNumber}
        {g.player.leftMidGame && " · left early"}
      </>
    }
    side={<Time value={g.endedAt} />}
  />
);
const gameColumns: Column<Game>[] = [
  { key: "role", label: "Role", render: (g) => <bdi className="font-medium">{roleName(g.player.dealtRoleId || g.player.roleId)}</bdi> },
  { key: "result", label: "Result", render: (g) => <Outcome g={g} /> },
  { key: "mode", label: "Mode", render: (g) => modeName(g.mode) },
  {
    key: "room",
    label: "Room",
    render: (g) => (
      <>
        <span className="font-mono">{g.roomId}</span> game {g.gameNumber}
      </>
    ),
  },
  { key: "note", label: "", render: (g) => (g.player.leftMidGame ? "Left early" : "") },
  { key: "date", label: "Ended", render: (g) => <Time value={g.endedAt} /> },
];

function CopyId({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        })
      }
      className="flex min-h-11 w-full items-center gap-2 text-left md:min-h-8"
      aria-label={copied ? "Copied" : "Copy device ID"}
    >
      <code className="min-w-0 truncate text-xs">{value}</code>
      {copied ? <Check size={15} className="shrink-0 text-emerald-600" /> : <Copy size={15} className="shrink-0 text-muted-foreground" />}
    </button>
  );
}

export function Overview({ id, detail, onAllGames }: { id: string; detail: PlayerDetail; onAllGames: () => void }) {
  const { player } = detail;
  const s = player.stats;
  const { data: last, error } = useCached(`player:${id}:last`, () => get<{ games: Game[] }>(`/admin/game-records?player=${id}&limit=3`));
  const facts: [string, string][] = [
    ["Games", num(s?.gamesPlayed)],
    ["Wins", num(s?.gamesWon)],
    ["Win rate", s?.gamesPlayed ? `${Math.round((s.gamesWon / s.gamesPlayed) * 100)}%` : "–"],
    ["Losses", num(s?.gamesLost)],
    ["Draws", num(s?.gamesDraw)],
    ["Kills", num(s?.totalKills)],
    ["Win streak", num(s?.currentWinStreak)],
    ["Best streak", num(s?.bestWinStreak)],
    ["Nights survived", num(s?.totalNightsSurvived)],
  ];
  return (
    <>
      <Panel>
        <dl className="grid grid-cols-3 gap-y-4">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel title="Last games" flush action={<button type="button" onClick={onAllGames} className="h-11 text-sm text-muted-foreground hover:text-foreground">All games</button>}>
        {!last ? (
          <div className="space-y-3 p-4">{error ? <p className="text-sm text-muted-foreground">Could not load the games.</p> : <Skeleton className="h-36" />}</div>
        ) : last.games.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No recorded games. Older ones are under Games, Rooms.</p>
        ) : (
          <ul className="divide-y">
            {last.games.map((g) => (
              <li key={g._id}>
                <Link href={`/games/history/${g._id}`} className="block px-4 py-3 hover:bg-accent/60 active:bg-accent">
                  {gameCard(g)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Account">
        <dl className="grid grid-cols-[6rem_1fr] items-center gap-y-1 text-sm">
          <dt className="text-muted-foreground">Joined</dt>
          <dd className="py-1">{fmtDateTime(player.createdAt)}</dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="py-1 break-all">{player.email || "None"}</dd>
          <dt className="text-muted-foreground">Device ID</dt>
          <dd className="min-w-0">{player.deviceId ? <CopyId value={player.deviceId} /> : "None"}</dd>
        </dl>
      </Panel>
    </>
  );
}

export function Games({ id, page, onPage }: { id: string; page: string; onPage: (page: number) => void }) {
  const list = useList<Game>("/admin/game-records", "games", { player: id, page });
  return (
    <List
      list={list}
      columns={gameColumns}
      card={gameCard}
      href={(g) => `/games/history/${g._id}`}
      noun={["game", "games"]}
      empty="No recorded games. Older ones are under Games, Rooms."
      onPage={onPage}
    />
  );
}

interface Frame {
  itemId: string;
  type: string;
  name: string;
  rarity: string;
}

const NONE = "none";

function amountOf(tx: Transaction) {
  const cards = tx.meta?.cards;
  if (cards) {
    const text = Object.entries(cards)
      .map(([k, n]) => `${n > 0 ? "+" : ""}${n} ${k === "beginner" ? "كرت بداية" : "كرت دائم"}`)
      .join(", ");
    return { text, up: Object.values(cards)[0] >= 0 };
  }
  return { text: `${tx.amount >= 0 ? "+" : ""}${num(tx.amount)}`, up: tx.amount >= 0 };
}

export function Coins({ id, detail, onChange }: { id: string; detail: PlayerDetail; onChange: () => void }) {
  const { data, error, refresh } = useCached(`player:${id}:coins`, () =>
    get<{ transactions: Transaction[] }>(`/admin/players/${id}/coins`),
  );
  // The player reloads after coins or cards change
  useEffect(() => {
    refresh();
  }, [detail.player, refresh]);
  const { data: items } = useCached("shop-items", () => get<{ items: Frame[] }>("/admin/shop-items"));
  const [frame, setFrame] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const current = detail.player.frame ?? NONE;
  const chosen = frame ?? current;
  const frames = items?.items.filter((i) => i.type === "frame") ?? [];

  const saveFrame = async () => {
    setBusy(true);
    try {
      await api.patch(`/admin/players/${id}/frame`, { frame: chosen === NONE ? null : chosen });
      saved("Frame saved");
      onChange();
    } catch {
      /* shown as a toast */
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Panel title={`Last coin changes · balance ${num(detail.player.coins)}`} flush>
        {!data ? (
          error ? <ErrorState title="Could not load coins" onRetry={refresh} /> : <Skeleton className="m-4 h-40" />
        ) : data.transactions.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No coin changes yet.</p>
        ) : (
          <ul className="divide-y">
            {data.transactions.map((tx) => {
              const a = amountOf(tx);
              return (
                <li key={tx._id} className="px-4 py-2.5">
                  <CardRow
                    title={coinType(tx.type)}
                    badge={<bdi className={cn("font-medium tabular-nums", a.up ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>{a.text}</bdi>}
                    detail={
                      <>
                        <Time value={tx.createdAt} />
                        {tx.meta?.reason && (
                          <>
                            {" · "}
                            <bdi>{tx.meta.reason}</bdi>
                          </>
                        )}
                        {tx.meta?.role && ` · ${tx.meta.role === "referrer" ? "invited a friend" : "was invited"}`}
                      </>
                    }
                    side={`balance ${num(tx.balance)}`}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel title="Frame">
        <div className="flex gap-2">
          <Select value={chosen} onValueChange={setFrame}>
            <SelectTrigger className="min-w-0 flex-1 md:max-w-xs" aria-label="Frame">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>No frame</SelectItem>
              {current !== NONE && !frames.some((f) => f.itemId === current) && <SelectItem value={current}>{current}</SelectItem>}
              {frames.map((f) => (
                <SelectItem key={f.itemId} value={f.itemId}>
                  <bdi>{f.name}</bdi> ({f.rarity})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={saveFrame} disabled={busy || chosen === current}>
            Give frame
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">The player gets the frame for free and it is put on.</p>
      </Panel>
      <PlayerDrawsCard playerId={id} onChange={onChange} />
    </>
  );
}

interface Friend {
  friendshipId: string;
  _id: string;
  name: string;
  stats?: { gamesWon?: number };
  since: string;
}

export function Social({ id, detail }: { id: string; detail: PlayerDetail }) {
  const { player, referral } = detail;
  const { data, error, refresh } = useCached(`player:${id}:friends`, () => get<{ friends: Friend[] }>(`/admin/players/${id}/friends`));

  const remove = async (f: Friend) => {
    const ok = await confirmAction({
      title: "Remove this friendship?",
      body: (
        <>
          <bdi>{player.name}</bdi> and <bdi>{f.name}</bdi> will no longer be friends.
        </>
      ),
      confirm: "Remove",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/admin/friendships/${f.friendshipId}`);
      saved("Friendship removed");
      refresh();
    } catch {
      /* shown as a toast */
    }
  };

  return (
    <>
      <Panel title="Invites">
        <dl className="grid grid-cols-[6rem_1fr] gap-y-3 text-sm">
          <dt className="text-muted-foreground">Their code</dt>
          <dd className="font-mono">{player.referralCode || "None yet"}</dd>
          <dt className="text-muted-foreground">Invited by</dt>
          <dd>
            {referral.referrer ? (
              <>
                <PlayerLink user={referral.referrer} />{" "}
                <span className="text-muted-foreground">({player.referralStatus === "rewarded" ? "rewarded" : "waiting for a first game"})</span>
              </>
            ) : (
              "Nobody"
            )}
          </dd>
        </dl>
      </Panel>
      <Panel title={`Players they invited (${referral.referred.length})`} flush>
        <ul className="divide-y text-sm">
          {referral.referred.map((r) => (
            <li key={r._id} className="flex min-h-12 items-center justify-between gap-3 px-4">
              <PlayerLink user={r} />
              <Status tone={r.referralStatus === "rewarded" ? "green" : "grey"}>
                {r.referralStatus === "rewarded" ? "Rewarded" : "Waiting"}
              </Status>
            </li>
          ))}
          {referral.referred.length === 0 && <li className="p-4 text-muted-foreground">None yet.</li>}
        </ul>
      </Panel>
      <Panel title={`Friends${data ? ` (${data.friends.length})` : ""}`} flush>
        <ul className="divide-y text-sm">
          {data?.friends.map((f) => (
            <li key={f.friendshipId} className="flex min-h-12 items-center justify-between gap-3 py-1 pr-2 pl-4">
              <span className="min-w-0">
                <PlayerLink user={f} className="block truncate" />
                <span className="text-xs text-muted-foreground">
                  {count(f.stats?.gamesWon ?? 0, "win")}
                  {f.since && ` · since ${fmtDate(f.since)}`}
                </span>
              </span>
              <Button variant="ghost" size="sm" onClick={() => remove(f)}>
                Remove
              </Button>
            </li>
          ))}
          {!data?.friends.length && (
            <li className="p-4 text-muted-foreground">{data ? "No friends yet." : error ? "Could not load friends." : "Loading…"}</li>
          )}
        </ul>
      </Panel>
    </>
  );
}

type History = PlayerHistory & {
  errors: { _id: string; key: string; message: string; app?: string; platform?: string; createdAt: string }[];
  errorCount: number;
};

export function HistoryTab({ id }: { id: string }) {
  const { data, error, refresh } = useCached(`player:${id}:history`, () => get<History>(`/admin/players/${id}/history`));
  const { data: names } = useCached(`player:${id}:names`, () =>
    get<{ logs: { _id: string; oldName: string; newName: string; changedAt: string }[] }>(`/admin/players/${id}/name-history`),
  );
  if (error && !data) return <ErrorState title="Could not load the history" onRetry={refresh} />;
  return (
    <>
      <Panel title="Reports and bans">
        {data ? <ReportHistory history={data} empty="Nobody has reported this player." /> : <Skeleton className="h-40" />}
      </Panel>
      <Panel title="Name changes" flush>
        <ul className="divide-y text-sm">
          {names?.logs.map((n) => (
            <li key={n._id} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
              <span className="min-w-0 break-words">
                <bdi className="text-muted-foreground">{n.oldName}</bdi> → <bdi className="font-medium">{n.newName}</bdi>
              </span>
              <Time value={n.changedAt} className="shrink-0 text-xs text-muted-foreground" />
            </li>
          ))}
          {!names?.logs.length && <li className="p-4 text-muted-foreground">{names ? "No name changes." : "Loading…"}</li>}
        </ul>
      </Panel>
      <Panel title={`App errors${data ? ` (${data.errorCount})` : ""}`} flush>
        <ul className="divide-y text-sm">
          {data?.errors.map((e) => (
            <li key={e._id}>
              <Link href={`/errors/view?key=${encodeURIComponent(e.key)}`} className="block space-y-0.5 px-4 py-2.5 hover:bg-accent/60 active:bg-accent">
                <span className="line-clamp-2 break-words">{e.message}</span>
                <span className="block text-xs text-muted-foreground">
                  <Time value={e.createdAt} />
                  {e.app && ` · ${e.app}`}
                  {e.platform && ` · ${e.platform}`}
                </span>
              </Link>
            </li>
          ))}
          {!data?.errors.length && <li className="p-4 text-muted-foreground">{data ? "No app errors." : "Loading…"}</li>}
        </ul>
      </Panel>
    </>
  );
}
