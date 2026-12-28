"use client";

import { useState } from "react";
import { Ban as BanIcon } from "lucide-react";
import BanDialog from "@/components/BanDialog";
import { confirmAction } from "@/components/Confirm";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { type Column } from "@/components/List";
import PlayerLink from "@/components/PlayerLink";
import Status from "@/components/Status";
import Time from "@/components/Time";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";

interface Ban {
  _id: string;
  deviceId: string;
  reason: string;
  players: { _id: string; name: string }[];
  bannedBy: { username: string } | null;
  bannedAt: string;
  expiresAt: string | null;
}

const Players = ({ b }: { b: Ban }) =>
  b.players.length ? (
    <span className="flex flex-wrap gap-x-3">
      {b.players.map((p) => (
        <PlayerLink key={p._id} user={p} />
      ))}
    </span>
  ) : (
    <span className="text-muted-foreground">No player on this phone</span>
  );

const Length = ({ b }: { b: Ban }) =>
  !b.expiresAt ? (
    <Status tone="red">Permanent</Status>
  ) : new Date(b.expiresAt) <= new Date() ? (
    <Status tone="grey">Expired</Status>
  ) : (
    <Status tone="amber">Until {fmtDateTime(b.expiresAt)}</Status>
  );

export default function BansPage() {
  const { params, set, reset, activeCount } = useListParams({ page: "1", search: "", status: "all" });
  const list = useList<Ban>("/admin/bans", "bans", toQuery(params));
  const [adding, setAdding] = useState(false);

  const unban = async (b: Ban) => {
    const names = b.players.map((p) => p.name).join(", ");
    const ok = await confirmAction({
      title: "Unban this phone?",
      body: (
        <>
          <bdi>{names || b.deviceId}</bdi> will be able to play again.
        </>
      ),
      confirm: "Unban",
    });
    if (!ok) return;
    try {
      await api.delete(`/admin/bans/${encodeURIComponent(b.deviceId)}`);
      saved("Phone unbanned");
      list.refresh();
    } catch {
      /* shown as a toast */
    }
  };

  const unbanButton = (b: Ban) => (
    <Button variant="outline" size="sm" onClick={() => unban(b)}>
      Unban
    </Button>
  );

  const columns: Column<Ban>[] = [
    { key: "players", label: "Player", render: (b) => <Players b={b} /> },
    { key: "reason", label: "Reason", render: (b) => <bdi className="block max-w-72 truncate">{b.reason || "–"}</bdi> },
    { key: "device", label: "Device ID", render: (b) => <code className="block max-w-40 truncate text-xs">{b.deviceId}</code> },
    { key: "banned", label: "Banned", render: (b) => <Time value={b.bannedAt} /> },
    { key: "length", label: "Length", render: (b) => <Length b={b} /> },
    { key: "actions", label: "", className: "text-right", render: unbanButton },
  ];

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Player, device or reason" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Type"
          value={params.status}
          onChange={(status) => set({ status })}
          options={[
            { value: "all", label: "All" },
            { value: "permanent", label: "Permanent" },
            { value: "temporary", label: "Temporary" },
            { value: "expired", label: "Expired" },
          ]}
        />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        card={(b) => (
          <div className="space-y-1.5 text-sm">
            <div className="flex items-start justify-between gap-3">
              <Players b={b} />
              <Length b={b} />
            </div>
            <p dir="auto" className="break-words">
              {b.reason || "No reason given"}
            </p>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 text-xs text-muted-foreground">
                <code className="block truncate">{b.deviceId}</code>
                <Time value={b.bannedAt} />
                {b.bannedBy && ` by ${b.bannedBy.username}`}
              </div>
              {unbanButton(b)}
            </div>
          </div>
        )}
        noun={["banned phone", "banned phones"]}
        empty={activeCount ? "No bans match these filters" : "No banned phones"}
        onPage={(p) => set({ page: String(p) })}
        activeCount={activeCount}
        onClear={reset}
        actions={
          <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
            <BanIcon />
            Ban a phone
          </Button>
        }
      />
      <BanDialog
        open={adding}
        onOpenChange={setAdding}
        title="Ban a phone"
        askDevice
        onBan={async (b) => {
          await api.post("/admin/bans", { deviceId: b.deviceId, reason: b.reason, ...(b.expiresAt && { expiresAt: b.expiresAt }) });
          saved("Phone banned");
          list.reload();
          return true;
        }}
      />
    </>
  );
}
