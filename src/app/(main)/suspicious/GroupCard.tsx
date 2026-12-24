"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { roleName } from "@/lib/roles";
import {
  ACTIONS,
  ENDINGS,
  PlayerLink,
  RESULTS,
  ReasonBadge,
  fmtClock,
  fmtLength,
  fmtTime,
  type FlaggedGame,
  type Group,
  type HellaRoom,
} from "./shared";

/** "4 × شيخ الدمازين, 1 × البعاتي", biggest first */
function setupOf(game: FlaggedGame) {
  const counts = new Map<string, number>();
  for (const p of game.players) counts.set(roleName(p.roleId), (counts.get(roleName(p.roleId)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

const NO_TARGET = ["skip", "damazeenProtect", "hellaDrum", "voteSkip"];

function GameRow({ game }: { game: FlaggedGame }) {
  const [open, setOpen] = useState(false);
  const sharing = game.players.filter((p) => p.phone);
  const { votes, hits, self } = game.firstVote;
  return (
    <div className="border-t first:border-t-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-accent/60 transition-colors"
      >
        <ChevronDown
          size={16}
          className={cn("mt-0.5 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-medium">
              <span className="font-mono">{game.roomId}</span> game {game.gameNumber}
            </span>
            <ReasonBadge reason={game.reason} />
            {sharing.length > 0 && game.reason !== "samePhone" && <ReasonBadge reason="samePhone" />}
            <span className="text-muted-foreground">
              {RESULTS[game.result] ?? game.result}
              {game.endedBy && ` ${ENDINGS[game.endedBy]}`} · {fmtLength(game.seconds)} · {fmtTime(game.endedAt)}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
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
                On one phone: <bdi>{sharing.map((p) => p.user?.name ?? "Deleted").join(", ")}</bdi>
              </span>
            )}
          </div>
        </div>
      </button>
      {open && (
        <div className="px-4 pb-4 pl-11 grid gap-6 md:grid-cols-2 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Players</p>
            <ul className="space-y-1">
              {game.players.map((p, i) => (
                <li key={i} className="flex flex-wrap items-center gap-x-2">
                  <PlayerLink user={p.user} />
                  <span className="text-muted-foreground">
                    <bdi>{roleName(p.roleId)}</bdi> · {p.outcome} · {p.status}
                    {p.leftMidGame && " · left early"}
                    {p.phone && ` · shared phone ${p.phone}`}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-muted-foreground">
              Roles dealt by <PlayerLink user={game.dealtBy} />
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Actions and votes</p>
            {game.actions.length ? (
              <ul className="space-y-1">
                {game.actions.map((a, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-1.5">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      R{a.round} {fmtClock(a.at)}
                    </span>
                    <PlayerLink user={a.player} />
                    <span>{ACTIONS[a.type] ?? a.type}</span>
                    {!NO_TARGET.includes(a.type) && <PlayerLink user={a.target} />}
                    {a.type === "jenabuCompare" && (
                      <>
                        <span>with</span>
                        <PlayerLink user={a.target2} />
                      </>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No actions recorded</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function GroupCard({ group }: { group: Group }) {
  const { games } = group;
  const rooms = new Set(games.map((g) => g.roomId)).size;
  const hosts = [...new Map(games.map((g) => [g.dealtBy?._id ?? "", g.dealtBy])).values()];
  return (
    <Card className="overflow-hidden pb-0 gap-0">
      <CardHeader className="pb-4">
        <CardTitle>
          {games.length} {games.length === 1 ? "game" : "games"}
          {rooms > 1 && ` in ${rooms} rooms`}
        </CardTitle>
        <p className="text-sm text-muted-foreground flex flex-wrap gap-x-1.5">
          <span>{hosts.length === 1 ? "Host:" : "Hosts:"}</span>
          {hosts.map((h, i) => (
            <PlayerLink key={h?._id ?? i} user={h} />
          ))}
        </p>
      </CardHeader>
      <CardContent className="p-0 border-t">
        {games.map((g) => (
          <GameRow key={g._id} game={g} />
        ))}
      </CardContent>
    </Card>
  );
}

export function HellaRoomCard({ room }: { room: HellaRoom }) {
  return (
    <Card className="overflow-hidden pb-0 gap-0">
      <CardHeader className="pb-4">
        <CardTitle>
          Room <span className="font-mono">{room._id}</span>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {room.firstNight} of {room.played} games won by the village on the first night
        </p>
        {room.ba3ati.length > 0 && (
          <p className="text-sm text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
            <span>Wins as Ba3ati:</span>
            {room.ba3ati.map((b, i) => (
              <span key={b.user?._id ?? i} className="tabular-nums">
                <PlayerLink user={b.user} /> {b.wins} of {b.games}
              </span>
            ))}
          </p>
        )}
      </CardHeader>
      <CardContent className="p-0 border-t">
        {room.games.map((g) => (
          <GameRow key={g._id} game={g} />
        ))}
      </CardContent>
    </Card>
  );
}
