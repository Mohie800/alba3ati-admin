"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { type Column } from "@/components/List";
import Status from "@/components/Status";
import Thumb from "@/components/Thumb";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { fmtDateTime } from "@/lib/format";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";
import PopupForm, { type Popup } from "./PopupForm";

function State({ p }: { p: Popup }) {
  const now = new Date().toISOString();
  if (!p.isActive) return <Status tone="grey">Off</Status>;
  if (p.endsAt && p.endsAt <= now) return <Status tone="grey">Ended</Status>;
  if (p.startsAt && p.startsAt > now) return <Status tone="blue">Scheduled</Status>;
  return <Status tone="green">On now</Status>;
}

const dates = (p: Popup) =>
  p.startsAt && new Date(p.startsAt) > new Date()
    ? `Starts ${fmtDateTime(p.startsAt)}`
    : p.endsAt
      ? `Until ${fmtDateTime(p.endsAt)}`
      : "No end";
const often = (p: Popup) => (p.frequency === "once" ? "Once" : "Every open");

const columns: Column<Popup>[] = [
  { key: "image", label: "", className: "w-20", render: (p) => <Thumb src={p.imageUrl} /> },
  {
    key: "title",
    label: "Pop-up",
    render: (p) => (
      <div className="max-w-96">
        <bdi className="block truncate font-medium">{p.title}</bdi>
        <bdi className="block truncate text-xs text-muted-foreground">{p.body}</bdi>
      </div>
    ),
  },
  { key: "often", label: "Each player", render: often },
  { key: "button", label: "Button", render: (p) => <bdi>{p.buttonText || "–"}</bdi> },
  { key: "state", label: "Status", render: (p) => <State p={p} /> },
  { key: "dates", label: "Dates", render: dates },
];

export default function PopupsPage() {
  const { params, set, reset, activeCount } = useListParams({ page: "1", search: "", status: "all" });
  const list = useList<Popup>("/admin/announcements", "announcements", toQuery(params));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<{ key: number; popup: Popup | null }>({ key: 0, popup: null });
  const edit = (popup: Popup | null) => {
    setEditing((e) => ({ key: e.key + 1, popup }));
    setOpen(true);
  };

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Title or text" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Status"
          value={params.status}
          onChange={(status) => set({ status })}
          options={[
            { value: "all", label: "All" },
            { value: "live", label: "On now" },
            { value: "scheduled", label: "Scheduled" },
            { value: "ended", label: "Ended" },
            { value: "inactive", label: "Off" },
          ]}
        />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        onOpen={edit}
        card={(p) => (
          <div className="flex items-center gap-3">
            <Thumb src={p.imageUrl} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <bdi className="min-w-0 truncate text-sm font-medium">{p.title}</bdi>
                <State p={p} />
              </div>
              <p className="mt-0.5 truncate text-[length:var(--text-meta)] text-muted-foreground">
                {often(p)} · {dates(p)}
              </p>
            </div>
          </div>
        )}
        noun={["pop-up", "pop-ups"]}
        empty={activeCount ? "No pop-ups match these filters" : "No pop-ups yet"}
        onPage={(p) => set({ page: String(p) })}
        activeCount={activeCount}
        onClear={reset}
        actions={
          <Button size="sm" onClick={() => edit(null)}>
            <Plus size={16} />
            New pop-up
          </Button>
        }
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <PopupForm key={editing.key} popup={editing.popup} onClose={() => setOpen(false)} onSaved={list.reload} />
      </Dialog>
    </>
  );
}
