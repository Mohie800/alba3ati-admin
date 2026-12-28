"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import DateFilter from "@/components/DateFilter";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { CardRow, type Column } from "@/components/List";
import Status, { type Tone } from "@/components/Status";
import Time from "@/components/Time";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { count, fmtDateTime, num } from "@/lib/format";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";
import { describeAudience, type Audience } from "./audience";
import PushForm from "./PushForm";

const TYPES: Record<string, { label: string; tone: Tone }> = {
  broadcast: { label: "Everyone", tone: "violet" },
  segment: { label: "Filtered", tone: "amber" },
  targeted: { label: "Picked players", tone: "blue" },
  contact_response: { label: "Message reply", tone: "grey" },
  game_forming: { label: "Game starting", tone: "green" },
};

interface Push {
  _id: string;
  title: string;
  body: string;
  type: string;
  recipientCount: number;
  audience?: Audience | null;
  sentBy: { username: string } | null;
  sentAt: string;
}

const Type = ({ type }: { type: string }) => <Status tone={TYPES[type]?.tone ?? "grey"}>{TYPES[type]?.label ?? type}</Status>;

const columns: Column<Push>[] = [
  { key: "title", label: "Title", render: (n) => <bdi className="block max-w-64 truncate font-medium">{n.title}</bdi> },
  { key: "body", label: "Text", render: (n) => <bdi className="block max-w-80 truncate text-muted-foreground">{n.body}</bdi> },
  { key: "type", label: "To", render: (n) => <Type type={n.type} /> },
  { key: "count", label: "Players", className: "text-right tabular-nums", render: (n) => num(n.recipientCount) },
  { key: "by", label: "Sent by", render: (n) => n.sentBy?.username || "Automatic" },
  { key: "date", label: "Date", render: (n) => <Time value={n.sentAt} /> },
];

export default function PushPage() {
  const { params, set, reset, activeCount } = useListParams({ page: "1", search: "", type: "all", from: "", to: "" });
  const list = useList<Push>("/admin/notifications", "notifications", toQuery(params));
  const [writing, setWriting] = useState(false);
  const [shown, setShown] = useState<Push | null>(null);

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Title or text" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="To"
          value={params.type}
          onChange={(type) => set({ type })}
          options={[{ value: "all", label: "All" }, ...Object.entries(TYPES).map(([value, { label }]) => ({ value, label }))]}
        />
        <DateFilter params={params} set={set} />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        onOpen={setShown}
        card={(n) => (
          <CardRow
            title={<bdi>{n.title}</bdi>}
            badge={<Type type={n.type} />}
            detail={<bdi>{n.body}</bdi>}
            side={
              <>
                {num(n.recipientCount)} · <Time value={n.sentAt} />
              </>
            }
          />
        )}
        noun={["push", "pushes"]}
        empty={activeCount ? "No pushes match these filters" : "No pushes sent yet"}
        onPage={(p) => set({ page: String(p) })}
        activeCount={activeCount}
        onClear={reset}
        actions={
          <Button size="sm" onClick={() => setWriting(true)}>
            <Plus size={16} />
            New push
          </Button>
        }
      />
      <PushForm open={writing} onOpenChange={setWriting} onSent={list.reload} />
      <Dialog open={!!shown} onOpenChange={(o) => !o && setShown(null)}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              <bdi>{shown?.title}</bdi>
            </DialogTitle>
          </DialogHeader>
          {shown && (
            <div className="space-y-3 text-sm">
              <p dir="auto" className="whitespace-pre-line">
                {shown.body}
              </p>
              <p className="text-muted-foreground">
                {TYPES[shown.type]?.label ?? shown.type}
                {shown.audience && ` (${describeAudience(shown.audience)})`} · {count(shown.recipientCount, "player")}
                <br />
                {shown.sentBy?.username || "Automatic"} · {fmtDateTime(shown.sentAt)}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
