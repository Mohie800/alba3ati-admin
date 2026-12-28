"use client";

import DateFilter from "@/components/DateFilter";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import GameFilters from "@/components/GameFilters";
import List, { CardRow, type Column } from "@/components/List";
import Time from "@/components/Time";
import { count } from "@/lib/format";
import { RESULTS, TYPES, fmtLength, modeName } from "@/lib/games";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";

interface Game {
  _id: string;
  roomId: string;
  gameNumber: number;
  mode: string;
  type: string;
  result: string;
  rounds: number;
  endedAt: string;
  seconds: number | null;
  playerCount: number;
}

const columns: Column<Game>[] = [
  {
    key: "room",
    label: "Room",
    render: (g) => (
      <>
        <span className="font-mono">{g.roomId}</span> <span className="text-muted-foreground">game {g.gameNumber}</span>
      </>
    ),
  },
  { key: "mode", label: "Mode", render: (g) => modeName(g.mode) },
  { key: "type", label: "Type", render: (g) => TYPES[g.type] ?? g.type },
  { key: "result", label: "Result", render: (g) => RESULTS[g.result] ?? g.result },
  { key: "players", label: "Players", className: "text-right tabular-nums", render: (g) => g.playerCount },
  { key: "rounds", label: "Rounds", sortKey: "rounds", className: "text-right tabular-nums", render: (g) => g.rounds },
  { key: "length", label: "Length", className: "text-right tabular-nums", render: (g) => fmtLength(g.seconds) },
  { key: "ended", label: "Ended", sortKey: "endedAt", render: (g) => <Time value={g.endedAt} /> },
];

export default function GameHistoryPage() {
  const { params, set, reset, activeCount } = useListParams({
    page: "1",
    search: "",
    mode: "all",
    type: "all",
    result: "all",
    from: "",
    to: "",
    sort: "-endedAt",
  });
  const list = useList<Game>("/admin/game-records", "games", toQuery(params));

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Room code or player" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Mode"
          value={params.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { value: "all", label: "All" },
            { value: "hella", label: "الحلة" },
            { value: "classic", label: "Classic" },
          ]}
        />
        <GameFilters params={params} set={set} />
        <DateFilter params={params} set={set} />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        href={(g) => `/games/history/${g._id}`}
        card={(g) => (
          <CardRow
            title={RESULTS[g.result] ?? g.result}
            badge={<Time value={g.endedAt} className="text-xs text-muted-foreground" />}
            detail={
              <>
                <span className="font-mono">{g.roomId}</span> game {g.gameNumber} · <bdi>{modeName(g.mode)}</bdi> · {TYPES[g.type]}
              </>
            }
            side={`${count(g.playerCount, "player")} · ${fmtLength(g.seconds)}`}
          />
        )}
        noun={["game", "games"]}
        empty={activeCount ? "No games match these filters" : "No finished games yet"}
        onPage={(p) => set({ page: String(p) })}
        sort={params.sort}
        onSort={(sort) => set({ sort })}
        activeCount={activeCount}
        onClear={reset}
      />
    </>
  );
}
