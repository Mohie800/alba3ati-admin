"use client";

import { Clock, ShieldBan, UserPlus, Users } from "lucide-react";
import ErrorState from "@/components/ErrorState";
import Panel from "@/components/Panel";
import PeriodPicker from "@/components/PeriodPicker";
import PlayerLink from "@/components/PlayerLink";
import StatsCard from "@/components/StatsCard";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { count, num } from "@/lib/format";
import { usePeriod } from "@/lib/period";

interface FriendshipStats {
  totalFriendships: number;
  totalBlocks: number;
  pendingRequests: number;
  friendshipsToday: number;
  friendshipsInPeriod: number;
  topConnected: { _id: string; name: string; friendCount: number }[];
}

export default function SocialPage() {
  const days = usePeriod();
  const { data, error, refresh } = useCached(`social:${days}`, async () => {
    const res = await api.get(`/admin/friendship-stats?days=${days}`);
    return res.data.data as FriendshipStats;
  }, { keep: true });

  return (
    <>
      <PeriodPicker />
      {error && !data ? (
        <ErrorState title="Could not load friendships" onRetry={refresh} />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatsCard loading={!data} label="New friendships" value={num(data?.friendshipsInPeriod)} hint={`${num(data?.friendshipsToday)} today`} icon={<UserPlus />} tone="emerald" />
            <StatsCard loading={!data} label="All friendships" value={num(data?.totalFriendships)} hint="all time" icon={<Users />} tone="rose" />
            <StatsCard loading={!data} label="Waiting requests" value={num(data?.pendingRequests)} hint="now" icon={<Clock />} tone="amber" />
            <StatsCard loading={!data} label="Blocks" value={num(data?.totalBlocks)} hint="all time" icon={<ShieldBan />} tone="red" />
          </div>
          <Panel title="Players with the most friends" flush>
            {!data ? (
              <Skeleton className="m-4 h-60" />
            ) : (
              <ol className="divide-y text-sm">
                {data.topConnected.map((p, i) => (
                  <li key={p._id} className="flex min-h-12 items-center gap-3 px-4">
                    <span className="w-5 text-muted-foreground tabular-nums">{i + 1}</span>
                    <PlayerLink user={p} className="min-w-0 flex-1 truncate" />
                    <span className="text-muted-foreground tabular-nums">{count(p.friendCount, "friend")}</span>
                  </li>
                ))}
                {data.topConnected.length === 0 && <li className="p-4 text-muted-foreground">No friendships yet.</li>}
              </ol>
            )}
          </Panel>
        </>
      )}
    </>
  );
}
