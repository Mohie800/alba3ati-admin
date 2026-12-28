"use client";

import { useState } from "react";
import ErrorState from "@/components/ErrorState";
import Panel from "@/components/Panel";
import SettingsForm, { LoadingSettings, NumberField, SwitchRow } from "@/components/SettingsForm";
import Status from "@/components/Status";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { setCached, useCached } from "@/lib/cache";
import { count } from "@/lib/format";
import { saveSettings, useSettings } from "@/lib/settings";

interface Role {
  roleId: string;
  name: string;
  color: string;
  locked: boolean;
  price: number;
  alwaysFree: boolean;
}

const KEY = "roles";

function RoleForm({ role, freeOnline, onClose }: { role: Role; freeOnline: boolean; onClose: () => void }) {
  const [price, setPrice] = useState<number | "">(role.price);
  const [locked, setLocked] = useState(role.locked);
  const [busy, setBusy] = useState(false);
  const problem =
    (!Number.isInteger(price) || Number(price) < 0) ? "Use a whole number, 0 or more" : locked && !price ? "A locked role needs a price" : "";

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await api.put(`/admin/roles/${role.roleId}`, { locked, price });
      setCached<Role[]>(KEY, (old) => old?.map((r) => (r.roleId === role.roleId ? data.data.role : r)));
      saved();
      onClose();
    } catch {
      setBusy(false);
    }
  };

  return (
    <DialogContent aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>
          <bdi>{role.name}</bdi>
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <NumberField label="Price (coins)" hint="0 makes it free everywhere. Offline, a role with a price must be bought." value={price} onChange={setPrice} />
        <SwitchRow
          label="Locked online"
          hint={freeOnline ? "Has no effect while all roles are free online" : "Only players who own it can use it"}
          checked={locked}
          onChange={setLocked}
        />
        <p className="min-h-5 text-[length:var(--text-meta)] text-destructive" role="status">
          {problem}
        </p>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save} disabled={busy || !!problem || (price === role.price && locked === role.locked)}>
          {busy ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export default function RolesPage() {
  const { data: roles, error, refresh } = useCached(KEY, async () => {
    const { data } = await api.get("/admin/roles");
    return data.data.roles as Role[];
  });
  const { data: settings } = useSettings();
  const freeOnline = settings?.onlineRolesFree !== false;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);

  if (error && !roles) return <ErrorState title="Could not load the roles" onRetry={refresh} />;

  return (
    <div className="max-w-2xl">
      {/* Without settings the form stays locked */}
      <LoadingSettings value={!settings}>
        <SettingsForm id="roles-online" title="Online games" values={{ onlineRolesFree: freeOnline }} onSave={saveSettings}>
          {(v, set) => (
            <SwitchRow
              label="All roles free online"
              hint="Everyone can use every role in online games. Offline, roles with a price must still be bought."
              checked={v.onlineRolesFree}
              onChange={(onlineRolesFree) => set({ onlineRolesFree })}
            />
          )}
        </SettingsForm>
      </LoadingSettings>

      <Panel title="Roles" flush>
        <ul className="divide-y">
          {roles?.map((r) => (
            <li key={r.roleId}>
              <button
                type="button"
                disabled={r.alwaysFree}
                onClick={() => {
                  setEditing(r);
                  setOpen(true);
                }}
                className="flex min-h-13 w-full items-center gap-3 px-4 text-left text-sm enabled:hover:bg-accent"
              >
                <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
                <bdi className="min-w-0 flex-1 truncate font-medium">{r.name}</bdi>
                {r.locked && <Status tone={freeOnline ? "grey" : "amber"}>Locked online</Status>}
                <span className="text-muted-foreground tabular-nums">
                  {r.alwaysFree ? "Always free" : r.price > 0 ? count(r.price, "coin") : "Free"}
                </span>
              </button>
            </li>
          ))}
          {!roles && Array.from({ length: 9 }, (_, i) => <li key={i} className="px-4 py-4"><Skeleton className="h-5 w-full" /></li>)}
        </ul>
      </Panel>
      <Dialog open={open} onOpenChange={setOpen}>
        {editing && <RoleForm key={`${editing.roleId}:${open}`} role={editing} freeOnline={freeOnline} onClose={() => setOpen(false)} />}
      </Dialog>
    </div>
  );
}
