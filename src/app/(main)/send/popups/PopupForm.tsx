"use client";

import { useState } from "react";
import { confirmAction } from "@/components/Confirm";
import Field from "@/components/Field";
import ImageField, { useImage } from "@/components/ImageField";
import { SwitchRow } from "@/components/SettingsForm";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import api, { UPLOAD } from "@/lib/api";
import { toLocalInput } from "@/lib/format";
import { isUrl } from "@/lib/settings";

export interface Popup {
  _id: string;
  title: string;
  body: string;
  imageUrl: string | null;
  buttonText: string | null;
  buttonAction: { type: "url" | "screen" | null; value: string | null } | null;
  frequency: "once" | "every_open";
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  priority: number;
}

// Must match ANNOUNCEMENT_SCREENS in the app
const SCREENS: [string, string][] = [
  ["shop", "Store"],
  ["earn-coins", "Earn coins"],
  ["leaderboard", "Leaderboard"],
  ["friends", "Friends"],
  ["profile", "Profile (invite friends)"],
  ["settings", "Settings"],
  ["public-rooms", "Public rooms"],
  ["notifications", "Notifications"],
];

const Pick = ({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) => (
  <Field label={label}>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full" aria-label={label}>
        <SelectValue placeholder="Choose" />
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

const iso = (local: string) => (local ? new Date(local).toISOString() : "");

/** Mount with a new key for each pop-up */
export default function PopupForm({ popup, onClose, onSaved }: { popup: Popup | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    title: popup?.title ?? "",
    body: popup?.body ?? "",
    buttonText: popup?.buttonText ?? "",
    action: popup?.buttonAction?.type ?? "none",
    target: popup?.buttonAction?.value ?? "",
    frequency: popup?.frequency ?? "once",
    isActive: popup?.isActive ?? true,
    startsAt: toLocalInput(popup?.startsAt),
    endsAt: toLocalInput(popup?.endsAt),
    priority: String(popup?.priority ?? 0),
  });
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const image = useImage(popup?.imageUrl);
  const [busy, setBusy] = useState(false);

  const button = f.action !== "none";
  const problem =
    (!f.title.trim() && "Add a title") ||
    (button && !f.buttonText.trim() && "Add the button text") ||
    (f.action === "url" && !isUrl(f.target.trim()) && "The link must start with https://") ||
    (f.action === "screen" && !f.target && "Choose a screen") ||
    (f.startsAt && f.endsAt && f.endsAt <= f.startsAt && "It must end after it starts");

  const run = async (work: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await work();
      saved(message);
      onSaved();
      onClose();
    } catch {
      setBusy(false);
    }
  };

  const save = () =>
    run(() => {
      const form = new FormData();
      const fields = {
        title: f.title.trim(),
        body: f.body.trim(),
        buttonText: button ? f.buttonText.trim() : "",
        buttonActionType: button ? f.action : "",
        buttonActionValue: button ? f.target.trim() : "",
        frequency: f.frequency,
        isActive: String(f.isActive),
        priority: f.priority || "0",
        startsAt: iso(f.startsAt),
        endsAt: iso(f.endsAt),
      };
      Object.entries(fields).forEach(([k, v]) => form.append(k, v));
      if (image.file) form.append("image", image.file);
      if (image.removed) form.append("removeImage", "true");
      return popup ? api.put(`/admin/announcements/${popup._id}`, form, UPLOAD) : api.post("/admin/announcements", form, UPLOAD);
    }, popup ? "Saved" : "Pop-up created");

  const remove = async () => {
    const ok = await confirmAction({
      title: "Delete this pop-up?",
      body: "Players who haven't seen it yet won't get it.",
      confirm: "Delete",
      destructive: true,
    });
    if (ok) run(() => api.delete(`/admin/announcements/${popup?._id}`), "Pop-up deleted");
  };

  return (
    <DialogContent form aria-describedby={undefined} className="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>{popup ? "Edit pop-up" : "New pop-up"}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-6 sm:grid-cols-[1fr_260px]">
        <div className="space-y-4">
          <SwitchRow label="On" checked={f.isActive} onChange={(isActive) => set({ isActive })} />
          <Field label="Title">
            <Input dir="auto" value={f.title} onChange={(e) => set({ title: e.target.value })} />
          </Field>
          <Field label="Text">
            <Textarea dir="auto" rows={4} value={f.body} onChange={(e) => set({ body: e.target.value })} />
          </Field>
          <ImageField label="Picture (optional)" hint="Wide pictures fit best, about 1200×675" image={image} optional />
          <Pick
            label="Button"
            value={f.action}
            onChange={(a) => set({ action: a as typeof f.action, target: "" })}
            options={[["none", "Just close (حسناً)"], ["url", "Opens a link"], ["screen", "Opens an app screen"]]}
          />
          {button && (
            <Field label="Button text">
              <Input dir="auto" value={f.buttonText} onChange={(e) => set({ buttonText: e.target.value })} />
            </Field>
          )}
          {f.action === "url" && (
            <Field label="Link">
              <Input type="url" inputMode="url" autoCapitalize="none" placeholder="https://" value={f.target} onChange={(e) => set({ target: e.target.value })} />
            </Field>
          )}
          {f.action === "screen" && <Pick label="Screen" value={f.target} onChange={(target) => set({ target })} options={SCREENS} />}
          <Pick
            label="Each player sees it"
            value={f.frequency}
            onChange={(v) => set({ frequency: v as Popup["frequency"] })}
            options={[["once", "Once"], ["every_open", "Every time the app opens"]]}
          />
          <Field label="Starts (optional)" hint="Empty: right away">
            <Input type="datetime-local" value={f.startsAt} onChange={(e) => set({ startsAt: e.target.value })} />
          </Field>
          <Field label="Ends (optional)" hint="Empty: until you turn it off">
            <Input type="datetime-local" value={f.endsAt} onChange={(e) => set({ endsAt: e.target.value })} />
          </Field>
          <Field label="Order" hint="Higher shows first">
            <Input type="number" inputMode="numeric" value={f.priority} onChange={(e) => set({ priority: e.target.value })} />
          </Field>
          {popup && (
            <Button variant="outline" className="text-destructive" onClick={remove} disabled={busy}>
              Delete pop-up
            </Button>
          )}
        </div>

        {/* Same look as the pop-up in the app */}
        <div className="sm:sticky sm:top-0 sm:self-start">
          <p className="mb-1.5 text-sm font-medium">Preview</p>
          <div className="rounded-2xl bg-[#1E1B3A] p-3">
            <div className="overflow-hidden rounded-xl border border-[#8B7355] bg-[#2A2650]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {image.src && <img src={image.src} alt="" className="aspect-video w-full object-cover" />}
              <div className="p-4 text-center" dir="rtl">
                <p className="font-bold text-[#E8D5B7]">{f.title || "العنوان"}</p>
                {f.body && <p className="mt-1 text-sm whitespace-pre-line text-gray-300">{f.body}</p>}
                <div className="mt-4 rounded-lg bg-[#C65D3B] py-2 text-sm font-bold text-white">{button ? f.buttonText || "زر" : "حسناً"}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <DialogFooter className="flex-wrap items-center">
        <p className="min-h-5 basis-full text-[length:var(--text-meta)] text-muted-foreground sm:flex-1 sm:basis-auto" role="status">
          {problem}
        </p>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save} disabled={busy || !!problem}>
          {busy ? "Saving…" : popup ? "Save" : "Create"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
