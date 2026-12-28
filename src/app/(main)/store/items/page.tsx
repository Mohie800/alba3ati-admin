"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { type Column } from "@/components/List";
import Status from "@/components/Status";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { count, fmtDate, num } from "@/lib/format";
import { asList } from "@/lib/useList";
import { useListParams } from "@/lib/useListParams";
import ItemForm from "./ItemForm";
import { Preview, RARITIES, RarityBadge, TYPES, type Item, type Rarity } from "./shared";

// Average draws per hit of a rarity, with the guarantees (legendary by 40, rare or better every 10).
const DRAWS_PER_HIT = { legendary: 24, rare: 5.78 } as const;

const price = (i: Item) => (i.type === "hellaPet" ? "Not sold" : count(i.price, "coin"));
const State = ({ i }: { i: Item }) => (i.isActive ? null : <Status tone="grey">Off</Status>);

const columns: Column<Item>[] = [
  { key: "preview", label: "", className: "w-16", render: (i) => <Preview item={i} size={36} /> },
  {
    key: "name",
    label: "Name",
    sortKey: "name",
    render: (i) => (
      <span className="flex items-center gap-2">
        <bdi className="font-medium">{i.name}</bdi>
        <State i={i} />
      </span>
    ),
  },
  { key: "id", label: "Item ID", render: (i) => <span className="text-muted-foreground">{i.itemId}</span> },
  { key: "type", label: "Type", render: (i) => TYPES[i.type] },
  { key: "rarity", label: "Rarity", render: (i) => <RarityBadge rarity={i.rarity} /> },
  { key: "price", label: "Price", sortKey: "price", render: price },
  { key: "order", label: "Order", sortKey: "sortOrder", render: (i) => i.sortOrder },
  { key: "added", label: "Added", sortKey: "createdAt", render: (i) => fmtDate(i.createdAt) },
];

const options = <T extends string>(all: Record<T, string>) => [
  { value: "all", label: "All" },
  ...Object.entries<string>(all).map(([value, label]) => ({ value, label })),
];

export default function ItemsPage() {
  const { params, set, reset, activeCount } = useListParams({ search: "", type: "all", rarity: "all", status: "all", sort: "sortOrder" });
  const { data, error, refresh } = useCached("shop-items", async () => {
    const res = await api.get("/admin/shop-items");
    return res.data.data as { items: Item[] };
  });
  const all = data?.items;
  const { search, type, rarity, status, sort } = params;

  const rows = useMemo(() => {
    const q = search.toLowerCase();
    const field = sort.replace("-", "") as "name" | "price" | "sortOrder" | "createdAt";
    const sign = sort.startsWith("-") ? -1 : 1;
    return all
      ?.filter(
        (i) =>
          (type === "all" || i.type === type) &&
          (rarity === "all" || i.rarity === rarity) &&
          (status === "all" || i.isActive === (status === "active")) &&
          (!q || i.name.toLowerCase().includes(q) || i.itemId.toLowerCase().includes(q)),
      )
      .sort((a, b) => sign * (typeof a[field] === "number" ? Number(a[field]) - Number(b[field]) : String(a[field]).localeCompare(String(b[field]))));
  }, [all, search, type, rarity, status, sort]);

  const pool = (r: Rarity) => all?.filter((i) => i.isActive && i.rarity === r && i.type !== "hellaPet").length ?? 0;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<{ key: number; item: Item | null }>({ key: 0, item: null });
  const edit = (item: Item | null) => {
    setEditing((e) => ({ key: e.key + 1, item }));
    setOpen(true);
  };

  return (
    <>
      <FilterBar
        search={{ value: search, onChange: (v) => set({ search: v }), placeholder: "Name or item ID" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect label="Type" value={type} onChange={(v) => set({ type: v })} options={options(TYPES)} />
        <FilterSelect
          label="Rarity"
          value={rarity}
          onChange={(v) => set({ rarity: v })}
          options={[{ value: "all", label: "All" }, ...Object.entries(RARITIES).map(([value, { label }]) => ({ value, label }))]}
        />
        <FilterSelect label="Status" value={status} onChange={(v) => set({ status: v })} options={options({ active: "On", inactive: "Off" })} />
      </FilterBar>
      <List
        list={asList(rows, { error, refresh })}
        columns={columns}
        onOpen={edit}
        card={(i) => (
          <div className="flex items-center gap-3">
            <Preview item={i} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <bdi className="min-w-0 truncate text-sm font-medium">{i.name}</bdi>
                <span className="flex shrink-0 gap-1.5">
                  <State i={i} />
                  <RarityBadge rarity={i.rarity} />
                </span>
              </div>
              <p className="mt-0.5 flex justify-between gap-2 text-[length:var(--text-meta)] text-muted-foreground">
                <span className="truncate">{TYPES[i.type]}</span>
                <span className="shrink-0 tabular-nums">{price(i)}</span>
              </p>
            </div>
          </div>
        )}
        noun={["item", "items"]}
        empty={activeCount ? "No items match these filters" : "No items yet"}
        sort={sort}
        onSort={(v) => set({ sort: v })}
        activeCount={activeCount}
        onClear={reset}
        actions={
          <Button size="sm" onClick={() => edit(null)}>
            <Plus size={16} />
            Add
          </Button>
        }
      />
      <section className="mt-6 text-sm">
        <h2 className="mb-1 font-semibold">In the draws</h2>
        <ul className="space-y-1 text-muted-foreground">
          {(["legendary", "rare", "common"] as const).map((r) => (
            <li key={r}>
              {RARITIES[r].label}: {num(pool(r))}
              {r !== "common" && pool(r) > 0 && `, about ${num(Math.round(DRAWS_PER_HIT[r] * pool(r)))} draws to get one particular item`}
            </li>
          ))}
        </ul>
      </section>
      <Dialog open={open} onOpenChange={setOpen}>
        <ItemForm
          key={editing.key}
          item={editing.item}
          newType={type === "nameColor" || type === "profilePicture" ? type : "frame"}
          nextOrder={Math.max(0, ...(all ?? []).map((i) => i.sortOrder + 1))}
          onClose={() => setOpen(false)}
          onSaved={refresh}
        />
      </Dialog>
    </>
  );
}
