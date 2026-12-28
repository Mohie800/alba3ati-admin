"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import ErrorState from "@/components/ErrorState";
import GameDetails from "@/components/GameDetails";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { count, fmtDateTime } from "@/lib/format";
import { ENDINGS, RESULTS, TYPES, fmtLength, modeName, type GameInfo } from "@/lib/games";

export default function GameRecordPage() {
  const { id } = useParams<{ id: string }>();
  const { data: game, error, refresh } = useCached(`game:${id}`, async () => {
    const { data } = await api.get(`/admin/game-records/${id}`);
    return data.data.game as GameInfo & { mode: string; type: string };
  });
  if (error && !game) return <ErrorState title="Could not load this game" onRetry={refresh} />;

  return (
    <>
      <PageHeader
        title={
          game ? (
            <>
              {RESULTS[game.result] ?? game.result} {game.endedBy && ENDINGS[game.endedBy]}
            </>
          ) : (
            "Game"
          )
        }
        meta={
          game && (
            <>
              <bdi>{modeName(game.mode)}</bdi> · {TYPES[game.type]} · {count(game.rounds, "round")} · {fmtLength(game.seconds)} ·{" "}
              {fmtDateTime(game.endedAt)}
            </>
          )
        }
      />
      {game ? (
        <>
          <Panel
            title={
              <>
                Room <span className="font-mono">{game.roomId}</span>, game {game.gameNumber}
              </>
            }
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href={`/games/history?search=${game.roomId}`}>All its games</Link>
              </Button>
            }
          >
            <GameDetails game={game} />
          </Panel>
        </>
      ) : (
        <Skeleton className="h-96 w-full rounded-xl" />
      )}
    </>
  );
}
