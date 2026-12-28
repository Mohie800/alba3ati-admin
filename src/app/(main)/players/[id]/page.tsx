"use client";

import { useParams } from "next/navigation";
import BackButton from "@/components/BackButton";
import ErrorState from "@/components/ErrorState";
import { PresenceLine, type Presence } from "@/components/Presence";
import Status from "@/components/Status";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { setCached, useCached, usePoll } from "@/lib/cache";
import { fmtDateTime, num } from "@/lib/format";
import type { PlayerDetail } from "@/lib/player";
import { useListParams } from "@/lib/useListParams";
import { cn } from "@/lib/utils";
import Actions from "./Actions";
import { Coins, Games, HistoryTab, Overview, Social } from "./tabs";

const TABS = [
  ["overview", "Overview"],
  ["games", "Games"],
  ["coins", "Coins and items"],
  ["social", "Social"],
  ["history", "History"],
] as const;
const ACCOUNTS = { guest: "Guest", google: "Google", apple: "Apple" };

export default function PlayerPage() {
  const { id } = useParams<{ id: string }>();
  const { params, set } = useListParams({ tab: "overview", page: "1" });
  const key = `player:${id}`;
  const { data, error, refresh } = useCached(key, async () => {
    const res = await api.get(`/admin/players/${id}`);
    return res.data.data as PlayerDetail;
  });

  usePoll(async () => {
    const res = await api.get(`/admin/players/${id}/presence`).catch(() => null);
    if (res) setCached<PlayerDetail>(key, (d) => d && { ...d, presence: res.data.data.presence as Presence });
  }, 15000);

  if (error && !data) return <ErrorState title="Could not load this player" onRetry={refresh} />;
  const player = data?.player;

  return (
    <>
      <BackButton className="hidden lg:inline-flex" />
      <div className="flex items-center gap-3">
        {player?.profilePicture?.startsWith("http") ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={player.profilePicture} alt="" referrerPolicy="no-referrer" className="size-14 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-muted text-xl font-semibold text-muted-foreground">
            {player && [...player.name][0]}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="flex h-7 items-center gap-2 text-lg font-bold">
            {player ? <bdi className="truncate">{player.name}</bdi> : <Skeleton className="h-5 w-32" />}
            {data?.deviceBanned && <Status tone="red">Banned</Status>}
          </h1>
          <PresenceLine presence={data?.presence} />
          <p className="h-5 truncate text-sm text-muted-foreground tabular-nums">
            {player && `${ACCOUNTS[player.authProvider] ?? player.authProvider} · ${num(player.coins)} coins`}
          </p>
        </div>
      </div>
      {data ? <Actions detail={data} onChange={refresh} /> : <Skeleton className="mt-3 h-11 md:h-9" />}
      {data?.ban && (
        <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/5 p-3 text-sm">
          Banned {data.ban.expiresAt ? `until ${fmtDateTime(data.ban.expiresAt)}` : "permanently"}: <bdi>{data.ban.reason}</bdi>
        </p>
      )}

      <nav aria-label="Player" className="mt-3 mb-4 flex h-11 border-b max-md:-mx-4">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-current={params.tab === value ? "page" : undefined}
            onClick={() => set({ tab: value })}
            className={cn(
              "flex-auto border-b-2 px-1 text-[length:var(--text-meta)] font-medium whitespace-nowrap md:flex-none md:px-4 md:text-sm",
              params.tab === value ? "border-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </nav>
      {!data ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : params.tab === "games" ? (
        <Games id={id} page={params.page} onPage={(p) => set({ page: String(p) })} />
      ) : params.tab === "coins" ? (
        <Coins id={id} detail={data} onChange={refresh} />
      ) : params.tab === "social" ? (
        <Social id={id} detail={data} />
      ) : params.tab === "history" ? (
        <HistoryTab id={id} />
      ) : (
        <Overview id={id} detail={data} onAllGames={() => set({ tab: "games" })} />
      )}
    </>
  );
}
