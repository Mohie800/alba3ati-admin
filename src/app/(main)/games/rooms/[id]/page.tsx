"use client";

import { useParams } from "next/navigation";
import ErrorState from "@/components/ErrorState";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import PlayerLink from "@/components/PlayerLink";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { count, fmtDateTime } from "@/lib/format";
import { RESULTS } from "@/lib/games";
import { roleName } from "@/lib/roles";

interface RoomDetail {
  _id: string;
  roomId: string;
  status: string;
  roundNumber: number;
  players: { player: { _id: string; name: string } | null; roleId: string | null; status: string; kills: number }[];
  isPublic?: boolean;
  isQuickPlay?: boolean;
  gamesCompleted?: number;
  gameHistory?: { result: string; endedAt: string; playerCount: number; rounds: number }[];
  createdAt: string;
}

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const { data: room, error, refresh } = useCached(`room:${id}`, async () => {
    const { data } = await api.get(`/admin/games/${id}`);
    return data.data.game as RoomDetail;
  });
  if (error && !room) return <ErrorState title="Could not load this room" onRetry={refresh} />;
  const history = room?.gameHistory ?? [];

  return (
    <>
      <PageHeader
        title={
          <>
            Room <span className="font-mono">{room?.roomId}</span>
          </>
        }
        meta={
          room && (
            <>
              <span className="capitalize">{room.status}</span> · {room.isQuickPlay ? "Quick play" : room.isPublic ? "Public" : "Private"} ·{" "}
              {count(room.gamesCompleted ?? 0, "game")} · {fmtDateTime(room.createdAt)}
            </>
          )
        }
      />
      {!room ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : (
        <>
          <Panel title={history.length > 1 ? "Players in the last game" : "Players"} flush>
            <ul className="divide-y text-sm">
              {room.players.map((p, i) => (
                <li key={i} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
                  <PlayerLink user={p.player} />
                  <span className="shrink-0 text-xs text-muted-foreground">
                    <bdi>{roleName(p.roleId)}</bdi> · {p.status}
                    {p.kills > 0 && ` · ${count(p.kills, "kill")}`}
                  </span>
                </li>
              ))}
              {room.players.length === 0 && <li className="p-4 text-muted-foreground">No players</li>}
            </ul>
          </Panel>
          {history.length > 0 && (
            <Panel title="Games in this room" flush>
              <ol className="divide-y text-sm">
                {history.map((h, i) => (
                  <li key={i} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
                    <span>
                      {i + 1}. {RESULTS[h.result] ?? h.result}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {count(h.playerCount, "player")} · {fmtDateTime(h.endedAt)}
                    </span>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
        </>
      )}
    </>
  );
}
