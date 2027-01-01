"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import BanDialog from "@/components/BanDialog";
import { confirmAction } from "@/components/Confirm";
import Field from "@/components/Field";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import Menu from "@/components/ui/menu";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { num } from "@/lib/format";
import { markReturning, lastUrl } from "@/lib/navMemory";
import type { PlayerDetail } from "@/lib/player";

type Form = "push" | "coins" | "email";

/** The player's main actions and their forms */
export default function Actions({ detail, onChange }: { detail: PlayerDetail; onChange: () => void }) {
  const { player, deviceBanned } = detail;
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [banning, setBanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const name = <bdi>{player.name}</bdi>;

  const open = (f: Form) => {
    setA(f === "email" ? (player.email ?? "") : "");
    setB("");
    setForm(f);
  };

  const amount = Math.trunc(Number(a));
  const forms = {
    push: {
      title: <>Send a push to {name}</>,
      button: "Send",
      valid: a.trim() && b.trim(),
      send: () =>
        api.post("/admin/notifications/send", { title: a.trim(), body: b.trim(), userIds: [player._id] }),
      done: () => "Push sent",
    },
    coins: {
      title: <>Adjust coins of {name}</>,
      button: "Save",
      valid: !!amount,
      send: () => api.post(`/admin/players/${player._id}/adjust-coins`, { amount, reason: b.trim() }),
      done: (n = amount) => `${n > 0 ? "Added" : "Took"} ${num(Math.abs(n))} coins`,
    },
    email: {
      title: <>Email of {name}</>,
      button: "Save",
      valid: true,
      send: () => api.patch(`/admin/players/${player._id}/email`, { email: a.trim() }),
      done: () => "Email saved",
    },
  };

  const submit = async (f: Form) => {
    setBusy(true);
    try {
      const { data } = await forms[f].send();
      saved(forms[f].done(data.data?.amount));
      setForm(null);
      onChange();
    } catch {
      /* shown as a toast; the form keeps its text */
    } finally {
      setBusy(false);
    }
  };

  const unban = async () => {
    if (!(await confirmAction({ title: "Unban this player?", body: <>{name} will be able to play again, on every phone they have used.</>, confirm: "Unban" }))) return;
    try {
      await api.delete(`/admin/players/${player._id}/ban`);
      saved("Player unbanned");
      onChange();
    } catch {
      /* shown as a toast */
    }
  };

  const remove = async () => {
    const ok = await confirmAction({
      title: "Delete this player?",
      body: <>{name}&apos;s account, friends and coin history are deleted. This cannot be undone.</>,
      confirm: "Delete player",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/admin/players/${player._id}`);
      saved("Player deleted");
      markReturning();
      router.replace(lastUrl("/players"), { scroll: false });
    } catch {
      /* shown as a toast */
    }
  };

  return (
    <>
      <div className="mt-3 flex items-center gap-2 max-md:[&>button]:px-2 max-md:[&>button:not([data-size=icon])]:flex-1">
        <Button variant="outline" onClick={() => open("push")}>
          Send push
        </Button>
        <Button variant="outline" onClick={() => open("coins")}>
          Adjust coins
        </Button>
        {deviceBanned ? (
          <Button variant="outline" onClick={unban}>
            Unban
          </Button>
        ) : (
          <Button variant="destructive" onClick={() => setBanning(true)}>
            Ban
          </Button>
        )}
        <Menu
          items={[
            { label: "Edit email", onSelect: () => open("email") },
            { label: "Delete player", onSelect: remove, destructive: true },
          ]}
        />
      </div>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent form={form === "push"} aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{form && forms[form].title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {form === "push" && (
              <>
                <Field label="Title">
                  <Input value={a} onChange={(e) => setA(e.target.value)} dir="auto" />
                </Field>
                <Field label="Text">
                  <Textarea value={b} onChange={(e) => setB(e.target.value)} rows={4} dir="auto" />
                </Field>
              </>
            )}
            {form === "coins" && (
              <>
                <Field label="Amount" hint={`Balance now: ${num(player.coins)}. Use a minus sign to take coins.`}>
                  <Input value={a} onChange={(e) => setA(e.target.value)} type="number" step={1} placeholder="50 or -20" />
                </Field>
                <Field label="Reason (optional)" hint="Kept in the coin history.">
                  <Input value={b} onChange={(e) => setB(e.target.value)} dir="auto" />
                </Field>
              </>
            )}
            {form === "email" && (
              <Field label="Email" hint="Leave empty to remove it.">
                <Input value={a} onChange={(e) => setA(e.target.value)} type="email" />
              </Field>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button onClick={() => form && submit(form)} disabled={busy || !form || !forms[form].valid}>
              {busy ? "Saving…" : form && forms[form].button}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BanDialog
        open={banning}
        onOpenChange={setBanning}
        title={<>Ban {name}</>}
        reasonHint="The player sees this on the ban screen. The ban covers every phone they have used."
        onBan={async (ban) => {
          await api.post(`/admin/players/${player._id}/ban`, {
            reason: ban.reason,
            ...(ban.expiresAt && { expiresAt: ban.expiresAt }),
          });
          saved("Player banned");
          onChange();
          return true;
        }}
      />
    </>
  );
}
