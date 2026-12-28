"use client";

import DateFilter from "@/components/DateFilter";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { CardRow, type Column } from "@/components/List";
import PlayerLink, { type UserRef } from "@/components/PlayerLink";
import Time from "@/components/Time";
import { num } from "@/lib/format";
import { coinType, coinTypeOptions, type Transaction } from "@/lib/player";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";
import { cn } from "@/lib/utils";

type Row = Transaction & { user: UserRef };

export const Amount = ({ value }: { value: number }) => (
  <span className={cn("font-medium tabular-nums", value >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
    {value >= 0 ? "+" : ""}
    {num(value)}
  </span>
);

const typeOf = (tx: Row) =>
  coinType(tx.type) + (tx.meta?.role ? ` (${tx.meta.role === "referrer" ? "invited a friend" : "was invited"})` : "");

const columns: Column<Row>[] = [
  { key: "user", label: "Player", render: (tx) => <PlayerLink user={tx.user} /> },
  { key: "type", label: "Type", render: typeOf },
  { key: "amount", label: "Amount", className: "text-right", render: (tx) => <Amount value={tx.amount} /> },
  { key: "balance", label: "Balance", className: "text-right tabular-nums", render: (tx) => num(tx.balance) },
  { key: "date", label: "Date", render: (tx) => <Time value={tx.createdAt} /> },
];

export default function Transactions() {
  const { params, set, reset, activeCount } = useListParams({
    page: "1",
    search: "",
    type: "all",
    direction: "all",
    from: "",
    to: "",
  });
  const list = useList<Row>("/admin/coin-transactions", "transactions", toQuery(params));

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Player name or ID" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect label="Type" value={params.type} onChange={(type) => set({ type })} options={[{ value: "all", label: "All" }, ...coinTypeOptions]} />
        <FilterSelect
          label="Direction"
          value={params.direction}
          onChange={(direction) => set({ direction })}
          options={[
            { value: "all", label: "All" },
            { value: "earn", label: "Earned" },
            { value: "spend", label: "Spent" },
          ]}
        />
        <DateFilter params={params} set={set} />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        card={(tx) => (
          <CardRow
            title={<PlayerLink user={tx.user} />}
            badge={<Amount value={tx.amount} />}
            detail={
              <>
                {typeOf(tx)} · <Time value={tx.createdAt} />
              </>
            }
            side={`balance ${num(tx.balance)}`}
          />
        )}
        noun={["coin change", "coin changes"]}
        empty={activeCount ? "Nothing matches these filters" : "No coin changes yet"}
        onPage={(p) => set({ page: String(p) })}
        activeCount={activeCount}
        onClear={reset}
      />
    </>
  );
}
