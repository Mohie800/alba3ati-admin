"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Field from "@/components/Field";
import { fmtDateTime, toLocalInput } from "@/lib/format";
import { cn } from "@/lib/utils";

const PRESETS = [1, 3, 7, 30];
const inDays = (days: number) => toLocalInput(Date.now() + days * 86400000);

/** Ban reason and length. `onBan` returns true once the ban is saved. */
export default function BanDialog({
  open,
  onOpenChange,
  title,
  askDevice = false,
  reasonHint = "The player sees this on the ban screen.",
  reasonRequired = true,
  onBan,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  askDevice?: boolean;
  reasonHint?: string;
  reasonRequired?: boolean;
  onBan: (ban: { deviceId: string; reason: string; expiresAt: string | null }) => Promise<boolean>;
}) {
  const [deviceId, setDeviceId] = useState("");
  const [reason, setReason] = useState("");
  const [until, setUntil] = useState("");
  const [preset, setPreset] = useState<number | null>(null);
  const [past, setPast] = useState(false);
  const [busy, setBusy] = useState(false);

  const pick = (days: number | null) => {
    setPreset(days);
    setUntil(days ? inDays(days) : "");
    setPast(false);
  };
  const valid = !past && (!askDevice || deviceId.trim()) && (!reasonRequired || reason.trim());

  const submit = async () => {
    setBusy(true);
    const ok = await onBan({
      deviceId: deviceId.trim(),
      reason: reason.trim(),
      expiresAt: until ? new Date(until).toISOString() : null,
    }).catch(() => false);
    setBusy(false);
    if (!ok) return;
    setDeviceId("");
    setReason("");
    pick(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent form aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          {askDevice && (
            <Field label="Device ID">
              <Input value={deviceId} onChange={(e) => setDeviceId(e.target.value)} autoCapitalize="none" autoCorrect="off" />
            </Field>
          )}
          <Field label={reasonRequired ? "Reason" : "Reason (optional)"} hint={reasonHint}>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} dir="auto" />
          </Field>
          <div className="space-y-2">
            <p className="text-sm font-medium">Length</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((d) => (
                <Button key={d} type="button" size="sm" variant={preset === d ? "default" : "outline"} onClick={() => pick(d)}>
                  {d} {d === 1 ? "day" : "days"}
                </Button>
              ))}
              <Button type="button" size="sm" variant={until ? "outline" : "default"} onClick={() => pick(null)}>
                Permanent
              </Button>
            </div>
            <Input
              type="datetime-local"
              aria-label="Ends at"
              value={until}
              onChange={(e) => {
                setPreset(null);
                setUntil(e.target.value);
                setPast(!!e.target.value && e.target.value <= toLocalInput(Date.now()));
              }}
            />
            <p className={cn("text-xs", past ? "text-destructive" : "text-muted-foreground")}>
              {past ? "Choose a time in the future." : until ? `Ends ${fmtDateTime(until)}. The player sees this date.` : "Permanent, until you unban the phone."}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={submit} disabled={busy || !valid}>
            {busy ? "Banning…" : until ? "Ban until this date" : "Ban permanently"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
