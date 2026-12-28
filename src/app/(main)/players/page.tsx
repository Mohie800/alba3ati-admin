"use client";

import DateFilter from "@/components/DateFilter";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { CardRow, type Column } from "@/components/List";
import { PresenceDot, type Presence } from "@/components/Presence";
import Status from "@/components/Status";
import { count, fmtDate, num } from "@/lib/format";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";

interface Player {
  _id: string;
  name: string;
  email: string | null;
  authProvider: "guest" | "google" | "apple";
  coins: number;
  stats?: { gamesPlayed?: number; gamesWon?: number };
  isBanned?: boolean;
  createdAt: string;
  presence?: Presence;
  lastSeenAt?: string | null;
}

const ACCOUNTS = { guest: "Guest", google: "Google", apple: "Apple" };

const Name = ({ p }: { p: Player }) => (
  <span className="flex min-w-0 items-center gap-2">
    <PresenceDot presence={p.presence && { ...p.presence, lastSeenAt: p.lastSeenAt }} />
    <bdi className="truncate font-medium">{p.name}</bdi>
    {p.isBanned && <Status tone="red">Banned</Status>}
  </span>
);

const columns: Column<Player>[] = [
  { key: "name", label: "Name", sortKey: "name", render: (p) => <Name p={p} /> },
  {
    key: "account",
    label: "Account",
    render: (p) => (
      <>
        {ACCOUNTS[p.authProvider]}
        {p.email && <span className="block max-w-56 truncate text-xs text-muted-foreground">{p.email}</span>}
      </>
    ),
  },
  { key: "coins", label: "Coins", sortKey: "coins", className: "text-right tabular-nums", render: (p) => num(p.coins) },
  { key: "games", label: "Games", sortKey: "gamesPlayed", className: "text-right tabular-nums", render: (p) => num(p.stats?.gamesPlayed) },
  { key: "wins", label: "Wins", sortKey: "gamesWon", className: "text-right tabular-nums", render: (p) => num(p.stats?.gamesWon) },
  { key: "joined", label: "Joined", sortKey: "createdAt", render: (p) => fmtDate(p.createdAt) },
];

export default function PlayersPage() {
  const { params, set, reset, activeCount } = useListParams({
    page: "1",
    search: "",
    online: "all",
    authProvider: "all",
    activity: "all",
    referred: "all",
    from: "",
    to: "",
    sort: "-createdAt",
  });
  const list = useList<Player>("/admin/players", "players", toQuery(params), { every: 30000 });

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Name, email, device or code" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Status"
          value={params.online}
          onChange={(online) => set({ online })}
          options={[
            { value: "all", label: "All" },
            { value: "yes", label: "Online now" },
          ]}
        />
        <FilterSelect
          label="Account"
          value={params.authProvider}
          onChange={(authProvider) => set({ authProvider })}
          options={[{ value: "all", label: "All" }, ...Object.entries(ACCOUNTS).map(([value, label]) => ({ value, label }))]}
        />
        <FilterSelect
          label="Activity"
          value={params.activity}
          onChange={(activity) => set({ activity })}
          options={[
            { value: "all", label: "All" },
            { value: "played", label: "Has played" },
            { value: "never", label: "Never played" },
          ]}
        />
        <FilterSelect
          label="Invited"
          value={params.referred}
          onChange={(referred) => set({ referred })}
          options={[
            { value: "all", label: "All" },
            { value: "yes", label: "Invited by a player" },
            { value: "no", label: "Not invited" },
          ]}
        />
        <DateFilter label="Joined" params={params} set={set} />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        href={(p) => `/players/${p._id}`}
        card={(p) => (
          <CardRow
            title={<Name p={p} />}
            badge={<span className="tabular-nums">{num(p.coins)} coins</span>}
            detail={`${ACCOUNTS[p.authProvider]} · ${count(p.stats?.gamesPlayed ?? 0, "game")}, ${count(p.stats?.gamesWon ?? 0, "win")}`}
            side={fmtDate(p.createdAt)}
          />
        )}
        noun={["player", "players"]}
        empty={activeCount ? "No players match these filters" : "No players yet"}
        onPage={(p) => set({ page: String(p) })}
        sort={params.sort}
        onSort={(sort) => set({ sort })}
        activeCount={activeCount}
        onClear={reset}
      />
    </>
  );
}
