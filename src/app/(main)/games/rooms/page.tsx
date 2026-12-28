"use client";

import DateFilter from "@/components/DateFilter";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import GameFilters from "@/components/GameFilters";
import List, { CardRow, type Column } from "@/components/List";
import Status, { type Tone } from "@/components/Status";
import Time from "@/components/Time";
import { count } from "@/lib/format";
import { RESULTS } from "@/lib/games";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";

interface Room {
  _id: string;
  roomId: string;
  status: string;
  players: unknown[];
  isPublic?: boolean;
  isQuickPlay?: boolean;
  gameResult?: string | null;
  roundNumber?: number;
  gamesCompleted?: number;
  createdAt: string;
}

const STATUS: Record<string, { label: string; tone: Tone }> = {
  playing: { label: "Playing", tone: "indigo" },
  waiting: { label: "Waiting", tone: "amber" },
  ended: { label: "Ended", tone: "grey" },
};
const RoomStatus = ({ status }: { status: string }) => (
  <Status tone={STATUS[status]?.tone ?? "grey"}>{STATUS[status]?.label ?? status}</Status>
);
const typeOf = (r: Room) => (r.isQuickPlay ? "Quick play" : r.isPublic ? "Public" : "Private");
/** Rooms that finished before games were counted have a result but no count */
const gamesIn = (r: Room) => (!r.gamesCompleted && r.gameResult ? null : (r.gamesCompleted ?? 0));

const columns: Column<Room>[] = [
  { key: "room", label: "Room", render: (r) => <span className="font-mono">{r.roomId}</span> },
  { key: "type", label: "Type", render: typeOf },
  { key: "status", label: "Status", render: (r) => <RoomStatus status={r.status} /> },
  { key: "result", label: "Last result", render: (r) => (r.gameResult ? RESULTS[r.gameResult] : "–") },
  { key: "games", label: "Games", sortKey: "games", className: "text-right tabular-nums", render: (r) => gamesIn(r) ?? "–" },
  { key: "players", label: "Players", sortKey: "players", className: "text-right tabular-nums", render: (r) => r.players.length },
  { key: "rounds", label: "Rounds", sortKey: "rounds", className: "text-right tabular-nums", render: (r) => r.roundNumber ?? "–" },
  { key: "created", label: "Created", sortKey: "createdAt", render: (r) => <Time value={r.createdAt} /> },
];

export default function RoomsPage() {
  const { params, set, reset, activeCount } = useListParams({
    page: "1",
    search: "",
    status: "all",
    type: "all",
    result: "all",
    rematch: "all",
    from: "",
    to: "",
    sort: "-createdAt",
  });
  const list = useList<Room>("/admin/games", "games", toQuery(params));

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Room code or player" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Status"
          value={params.status}
          onChange={(status) => set({ status })}
          options={[{ value: "all", label: "All" }, ...Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))]}
        />
        <GameFilters params={params} set={set} />
        <FilterSelect
          label="Rematch"
          value={params.rematch}
          onChange={(rematch) => set({ rematch })}
          options={[
            { value: "all", label: "All" },
            { value: "yes", label: "Had rematches" },
            { value: "no", label: "No rematch" },
          ]}
        />
        <DateFilter label="Created" params={params} set={set} />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        href={(r) => `/games/rooms/${r._id}`}
        card={(r) => (
          <CardRow
            title={<span className="font-mono">{r.roomId}</span>}
            badge={<RoomStatus status={r.status} />}
            detail={[typeOf(r), gamesIn(r) !== null && count(gamesIn(r)!, "game"), r.gameResult && RESULTS[r.gameResult]]
              .filter(Boolean)
              .join(" · ")}
            side={<Time value={r.createdAt} />}
          />
        )}
        noun={["room", "rooms"]}
        empty={activeCount ? "No rooms match these filters" : "No rooms yet"}
        onPage={(p) => set({ page: String(p) })}
        sort={params.sort}
        onSort={(sort) => set({ sort })}
        activeCount={activeCount}
        onClear={reset}
      />
    </>
  );
}
