"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { confirmAction } from "@/components/Confirm";
import Field from "@/components/Field";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import api, { SLOW } from "@/lib/api";
import { setCached, useStored } from "@/lib/cache";
import { count, num } from "@/lib/format";
import { EMPTY_SEGMENT, toAudience, type Segment } from "./audience";

type Player = { _id: string; name: string };
type To = "all" | "segment" | "players";

const EMPTY = { title: "", body: "", to: "all" as To, segment: EMPTY_SEGMENT, players: [] as Player[] };
const DRAFT = "draft:push";

/** Players matching the audience: all of them, and those with push on */
function useReach(audience: string | null) {
  const [result, setResult] = useState<{ of: string; total: number; reachable: number } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (audience === null) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post(
          "/admin/notifications/audience-count",
          { audience: audience ? JSON.parse(audience) : undefined },
          { suppressToast: true },
        );
        if (stale) return;
        setResult({ of: audience, ...data.data });
        setFailed(null);
      } catch {
        if (!stale) setFailed(audience);
      }
    }, 350);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [audience, attempt]);
  return {
    reach: result && result.of === audience ? result : null,
    failed: audience !== null && failed === audience,
    retry: () => {
      setFailed(null);
      setAttempt((n) => n + 1);
    },
  };
}

function PlayerPicker({ picked, onChange }: { picked: Player[]; onChange: (p: Player[]) => void }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ q: string; players: Player[] }>({ q: "", players: [] });
  const q = text.trim();
  useEffect(() => {
    if (!q) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const players = await api
        .get("/admin/players", { params: { search: q, limit: 20 } })
        .then(({ data }) => data.data.players as Player[])
        .catch(() => []);
      if (!stale) setFound({ q, players });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q]);
  const options = found.players.filter((p) => !picked.some((s) => s._id === p._id));

  return (
    <div className="space-y-2">
      <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Player name or email" aria-label="Find players" />
      {q && (
        <ul className="max-h-56 divide-y overflow-y-auto rounded-md border">
          {options.map((p) => (
            <li key={p._id}>
              <button
                type="button"
                className="min-h-11 w-full px-3 text-left text-sm hover:bg-accent"
                onClick={() => {
                  onChange([...picked, p]);
                  setText("");
                }}
              >
                <bdi>{p.name}</bdi>
              </button>
            </li>
          ))}
          {options.length === 0 && <li className="flex min-h-11 items-center px-3 text-sm text-muted-foreground">{found.q === q ? "No players found" : "Searching…"}</li>}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {picked.map((p) => (
          <button
            key={p._id}
            type="button"
            aria-label={`Remove ${p.name}`}
            onClick={() => onChange(picked.filter((s) => s._id !== p._id))}
            className="flex min-h-11 items-center gap-2 rounded-md bg-muted px-3 text-sm md:min-h-8"
          >
            <bdi>{p.name}</bdi>
            <X size={14} />
          </button>
        ))}
      </div>
    </div>
  );
}

const Pick = ({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) => (
  <Field label={label}>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, l]) => (
          <SelectItem key={v} value={v}>
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </Field>
);

function SegmentFields({ segment: s, set }: { segment: Segment; set: (patch: Partial<Segment>) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 rounded-lg border p-3">
      <div className="col-span-2">
        <Pick
          label="Games"
          value={s.activity}
          onChange={(activity) => set({ activity })}
          options={[["any", "Any"], ["never", "Never played"], ["played", "Played at least one"]]}
        />
      </div>
      {s.activity !== "never" && (
        <>
          <Field label="At least (games)">
            <Input type="number" inputMode="numeric" min={0} placeholder="Any" value={s.minGames} onChange={(e) => set({ minGames: e.target.value })} />
          </Field>
          <Field label="At most (games)">
            <Input type="number" inputMode="numeric" min={0} placeholder="Any" value={s.maxGames} onChange={(e) => set({ maxGames: e.target.value })} />
          </Field>
        </>
      )}
      <Pick
        label="Account"
        value={s.authProvider}
        onChange={(authProvider) => set({ authProvider })}
        options={[["any", "Any"], ["guest", "Guest"], ["google", "Google"], ["apple", "Apple"]]}
      />
      <Pick label="Invited" value={s.referred} onChange={(referred) => set({ referred })} options={[["any", "Any"], ["yes", "Yes"], ["no", "No"]]} />
      <Field label="Joined from">
        <Input type="date" value={s.joinedFrom} onChange={(e) => set({ joinedFrom: e.target.value })} />
      </Field>
      <Field label="Joined to">
        <Input type="date" value={s.joinedTo} onChange={(e) => set({ joinedTo: e.target.value })} />
      </Field>
    </div>
  );
}

export default function PushForm({ open, onOpenChange, onSent }: { open: boolean; onOpenChange: (open: boolean) => void; onSent: () => void }) {
  const form = useStored<typeof EMPTY>(DRAFT) ?? EMPTY;
  const set = (patch: Partial<typeof EMPTY>) => setCached(DRAFT, { ...form, ...patch });
  const [busy, setBusy] = useState(false);
  const { to, segment, players } = form;
  const title = form.title.trim();
  const body = form.body.trim();

  const audience = toAudience(segment);
  const noFilter = Object.keys(audience).length === 0;
  const counting = !open || to === "players" || (to === "segment" && noFilter) ? null : to === "segment" ? JSON.stringify(audience) : "";
  const { reach, failed, retry } = useReach(counting);
  const recipients = to === "players" ? players.length : (reach?.reachable ?? null);

  const send = async () => {
    const ok = await confirmAction({
      title: `Send to ${count(recipients ?? 0, "player")}?`,
      body: (
        <>
          <bdi className="block font-medium text-foreground">{title}</bdi>
          <bdi className="block whitespace-pre-line">{body}</bdi>
          <span className="mt-2 block">A sent push can&apos;t be taken back.</span>
        </>
      ),
      confirm: "Send",
    });
    if (!ok) return;
    setBusy(true);
    try {
      await api.post(
        "/admin/notifications/send",
        {
          title,
          body,
          ...(to === "players" ? { userIds: players.map((p) => p._id) } : to === "segment" ? { audience } : {}),
        },
        SLOW,
      );
      setCached(DRAFT, EMPTY);
      saved("Push sent");
      onOpenChange(false);
      onSent();
    } catch {
      /* the API client shows the error */
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent form aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>New push</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* How it looks on the phone */}
          <div className="flex min-h-20 gap-3 rounded-2xl bg-muted p-3" dir="rtl">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">ب</div>
            <div className="min-w-0 text-sm">
              <p className="truncate font-semibold">{title || "العنوان"}</p>
              <p className="line-clamp-3 whitespace-pre-line text-muted-foreground">{body || "نص الإشعار"}</p>
            </div>
          </div>
          <Field label="Title">
            <Input dir="auto" value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </Field>
          <Field label="Text">
            <Textarea dir="auto" rows={3} value={form.body} onChange={(e) => set({ body: e.target.value })} />
          </Field>
          <Pick
            label="To"
            value={to}
            onChange={(v) => set({ to: v as To })}
            options={[["all", "Everyone"], ["segment", "Players matching filters"], ["players", "Players I pick"]]}
          />
          {to === "segment" && <SegmentFields segment={segment} set={(patch) => set({ segment: { ...segment, ...patch } })} />}
          {to === "players" && <PlayerPicker picked={players} onChange={(p) => set({ players: p })} />}
          <p className="flex min-h-6 items-center gap-2 text-sm text-muted-foreground" role="status">
            {to === "players"
              ? `${count(players.length, "player")} picked`
              : counting === null
                ? "Choose at least one filter"
                : failed
                  ? "Could not count the players."
                  : reach
                    ? `Reaches ${count(reach.reachable, "player")} with push on, of ${num(reach.total)}`
                    : "Counting players…"}
            {failed && (
              <button type="button" className="underline underline-offset-4" onClick={retry}>
                Try again
              </button>
            )}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={send} disabled={busy || !title || !body || !recipients}>
            {busy ? "Sending…" : "Send"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
