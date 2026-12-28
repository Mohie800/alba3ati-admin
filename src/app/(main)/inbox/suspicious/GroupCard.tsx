"use client";

import { useState } from "react";
import { Check, ChevronDown, Undo2 } from "lucide-react";
import GameDetails from "@/components/GameDetails";
import PlayerLink from "@/components/PlayerLink";
import Status from "@/components/Status";
import { Button } from "@/components/ui/button";
import { count, fmtDateTime } from "@/lib/format";
import { ENDINGS, RESULTS, fmtLength } from "@/lib/games";
import { roleName } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { ReasonBadge, type FlaggedGame, type Group, type HellaRoom } from "./shared";

/** "4 × شيخ الدمازين, 1 × البعاتي", biggest first */
function setupOf(game: FlaggedGame) {
  const counts = new Map<string, number>();
  for (const p of game.players) counts.set(roleName(p.roleId), (counts.get(roleName(p.roleId)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

const Chevron = ({ open }: { open: boolean }) => (
  <ChevronDown size={18} className={cn("shrink-0 text-muted-foreground", !open && "-rotate-90")} />
);

function GameRow({ game }: { game: FlaggedGame }) {
  const [open, setOpen] = useState(false);
  const sharing = game.players.filter((p) => p.phone);
  const { votes, hits, self } = game.firstVote;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-start gap-2 px-4 py-3 text-left hover:bg-accent/60"
      >
        <Chevron open={open} />
        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="font-medium">
              <span className="font-mono">{game.roomId}</span> game {game.gameNumber}
            </span>
            <ReasonBadge reason={game.reason} />
            {sharing.length > 0 && game.reason !== "samePhone" && <ReasonBadge reason="samePhone" />}
          </span>
          <span className="block text-xs text-muted-foreground">
            {RESULTS[game.result] ?? game.result}
            {game.endedBy && ` ${ENDINGS[game.endedBy]}`} · {fmtLength(game.seconds)} · {fmtDateTime(game.endedAt)}
          </span>
          <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {setupOf(game).map(([role, n]) => (
              <span key={role}>
                {n} × <bdi>{role}</bdi>
              </span>
            ))}
            {game.firstNight.attacks > 0 && (
              <span className="text-foreground">
                {game.firstNight.hits} of {game.firstNight.attacks} الدمازين attacks hit a Ba3ati on night 1
              </span>
            )}
            {votes > 0 && (
              <span className="text-foreground">
                {hits} of {votes} first votes hit a Ba3ati
                {self > 0 && " · a Ba3ati voted for themselves"}
              </span>
            )}
            {sharing.length > 0 && (
              <span className="text-foreground">
                On one phone: <bdi>{sharing.map((p) => p.user?.name ?? "Deleted player").join(", ")}</bdi>
              </span>
            )}
          </span>
        </span>
      </button>
      {open && (
        <div className="px-4 pb-4 md:pl-10">
          <GameDetails game={game} />
        </div>
      )}
    </li>
  );
}

type Item = { kind: "classic"; item: Group } | { kind: "hella"; item: HellaRoom };

/** One suspicious group. Its games stay collapsed until opened. */
export function GroupCard({ kind, item, onReview }: Item & { onReview: (reviewed: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const { games, reviewed, newSinceReview } = item;
  const rooms = new Set(games.map((g) => g.roomId)).size;
  const hosts = [...new Map(games.map((g) => [g.dealtBy?._id ?? "", g.dealtBy])).values()];
  return (
    <section className={cn("mb-3 overflow-hidden rounded-xl border bg-card", reviewed && "opacity-70")}>
      <div className="space-y-1 p-4 pb-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">
            {kind === "hella" ? (
              <>
                Room <span className="font-mono">{item._id}</span>
              </>
            ) : (
              <>
                {count(games.length, "game")}
                {rooms > 1 && ` in ${rooms} rooms`}
              </>
            )}
          </h3>
          <Status tone="grey">{kind === "hella" ? "الحلة" : "Classic"}</Status>
          {reviewed && <Status tone="green">Reviewed</Status>}
          {!reviewed && newSinceReview > 0 && <Status tone="amber">{newSinceReview} new since your review</Status>}
        </div>
        {kind === "hella" ? (
          <>
            <p className="text-muted-foreground">
              Village won {item.firstNight} of {item.played} games on the first night
            </p>
            {item.ba3ati.length > 0 && (
              <p className="flex flex-wrap gap-x-3 text-muted-foreground">
                Wins as Ba3ati:
                {item.ba3ati.map((b, i) => (
                  <span key={b.user?._id ?? i} className="tabular-nums">
                    <PlayerLink user={b.user} className="text-foreground" /> {b.wins} of {b.games}
                  </span>
                ))}
              </p>
            )}
          </>
        ) : (
          <p className="flex flex-wrap gap-x-2 text-muted-foreground">
            {hosts.length === 1 ? "Host:" : "Hosts:"}
            {hosts.map((h, i) => (
              <PlayerLink key={h?._id ?? i} user={h} className="text-foreground" />
            ))}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 px-2 pb-2">
        <Button variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <Chevron open={open} />
          {open ? "Hide games" : `Show ${count(games.length, "game")}`}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onReview(!reviewed)}>
          {reviewed ? <Undo2 /> : <Check />}
          {reviewed ? "Undo" : "Mark as reviewed"}
        </Button>
      </div>
      {open && (
        <ul className="divide-y border-t">
          {games.map((g) => (
            <GameRow key={g._id} game={g} />
          ))}
        </ul>
      )}
    </section>
  );
}
