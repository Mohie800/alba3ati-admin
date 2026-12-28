"use client";

import { useState } from "react";
import { confirmAction } from "@/components/Confirm";
import Field from "@/components/Field";
import ImageField, { useImage } from "@/components/ImageField";
import { NumberField, SwitchRow } from "@/components/SettingsForm";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import api, { UPLOAD } from "@/lib/api";
import { Preview, RARITIES, TYPES, type FrameType, type Item, type ItemType, type Rarity } from "./shared";

const HEX = /^#[0-9a-f]{6}$/i;

function Pick<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <Field label={label}>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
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
}

const ColorField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <Field label={label}>
    <span className="flex gap-2">
      <input
        type="color"
        aria-label={`${label} picker`}
        value={HEX.test(value) ? value : "#000000"}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-12 shrink-0 cursor-pointer rounded border md:h-9"
      />
      <Input value={value} onChange={(e) => onChange(e.target.value.trim())} autoCapitalize="none" />
    </span>
  </Field>
);

/** Mount with a new key for each item */
export default function ItemForm({
  item,
  newType,
  nextOrder,
  onClose,
  onSaved,
}: {
  item: Item | null;
  newType: Exclude<ItemType, "hellaPet">;
  nextOrder: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [type, setType] = useState<ItemType>(item?.type ?? newType);
  const [f, setF] = useState({
    itemId: item?.itemId ?? "",
    name: item?.name ?? "",
    price: (item?.price ?? "") as number | "",
    sortOrder: (item?.sortOrder ?? nextOrder) as number | "",
    rarity: item?.rarity ?? ("common" as Rarity),
    banner: item?.drawBanner ?? ("all" as "all" | "standard" | "beginner"),
    isActive: item?.isActive ?? true,
    frameType: item?.frameType ?? ("color" as FrameType),
    color: item?.frameData?.color ?? "#E74C3C",
    from: item?.frameData?.colors?.[0] ?? "#FF6B35",
    to: item?.frameData?.colors?.[1] ?? "#F1C40F",
    border: (item?.frameData?.borderWidth ?? 3) as number | "",
  });
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const image = useImage(item?.imageUrl);
  const [busy, setBusy] = useState(false);

  const pet = type === "hellaPet";
  const picture = type === "profilePicture";
  const frameType = type === "nameColor" ? "color" : f.frameType;
  const border = { borderWidth: Number(f.border) };
  const frameData =
    type === "nameColor"
      ? { color: f.color }
      : frameType === "gradient"
        ? { colors: [f.from, f.to], ...border }
        : frameType === "color"
          ? { color: f.color, ...border }
          : {};
  const colors = type === "nameColor" || (type === "frame" && frameType === "color") ? [f.color] : type === "frame" && frameType === "gradient" ? [f.from, f.to] : [];
  const problem =
    (picture && !image.src && "Choose a picture") ||
    (!item && !f.itemId.trim() && "Add an item ID") ||
    (!f.name.trim() && "Add a name") ||
    (!pet && (f.price === "" || f.price < 0) && "Add a price") ||
    ([f.price, f.sortOrder, f.border].some((n) => n !== "" && !Number.isInteger(n)) && "Use whole numbers") ||
    (f.sortOrder === "" && "Add an order") ||
    (colors.some((c) => !HEX.test(c)) && "Colours must look like #E74C3C");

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
      const shared = { name: f.name.trim(), sortOrder: f.sortOrder, rarity: f.rarity, isActive: f.isActive };
      const id = item ? {} : { itemId: f.itemId.trim() };
      // Pets are never sold for coins and their art ships with the app
      if (pet) return api.put(`/admin/shop-items/${item?._id}`, shared);
      const sold = { ...id, ...shared, type, price: f.price, drawBanner: f.banner === "all" ? "" : f.banner };
      if (!picture) {
        const body = { ...sold, frameType, frameData };
        return item ? api.put(`/admin/shop-items/${item._id}`, body) : api.post("/admin/shop-items", body);
      }
      const form = new FormData();
      Object.entries(sold).forEach(([k, v]) => form.append(k, String(v)));
      if (image.file) form.append("image", image.file);
      return item ? api.put(`/admin/shop-items/${item._id}`, form, UPLOAD) : api.post("/admin/shop-items", form, UPLOAD);
    }, item ? "Saved" : "Item added");

  const remove = async () => {
    const ok = await confirmAction({
      title: `Delete ${item?.name}?`,
      body: "It leaves the store and the draws for good. To hide it for now, switch it off instead.",
      confirm: "Delete",
      destructive: true,
    });
    if (ok) run(() => api.delete(`/admin/shop-items/${item?._id}`), "Item deleted");
  };

  return (
    <DialogContent form aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>{item ? `Edit ${TYPES[type].toLowerCase()}` : "New item"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <div className="flex h-28 items-center justify-center rounded-xl bg-muted">
          <Preview item={{ type, frameType, frameData, imageUrl: null }} src={image.src} size={88} />
        </div>
        <SwitchRow
          label="On"
          hint={pet ? "Players can get and wear it" : "In the store and the draws"}
          checked={f.isActive}
          onChange={(isActive) => set({ isActive })}
        />
        {!item && (
          <Pick<ItemType>
            label="Type"
            value={type}
            onChange={setType}
            options={(["frame", "nameColor", "profilePicture"] as const).map((t) => [t, TYPES[t]])}
          />
        )}
        {picture && <ImageField label="Picture" hint="Cropped to a square" image={image} />}
        <Field label="Name (Arabic)">
          <Input dir="rtl" value={f.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field
          label="Item ID"
          hint={item ? "Can't be changed" : type === "frame" && frameType === "image" ? "Must match a frame that ships with the app, e.g. wings1" : "Small English letters, e.g. color_red"}
        >
          <Input value={f.itemId} disabled={!!item} autoCapitalize="none" autoCorrect="off" onChange={(e) => set({ itemId: e.target.value })} />
        </Field>
        {type === "frame" && (
          <Pick<FrameType>
            label="Frame style"
            value={f.frameType}
            onChange={(v) => set({ frameType: v })}
            options={[["color", "One colour"], ["gradient", "Two colours"], ["image", "Picture in the app"]]}
          />
        )}
        {colors.length === 1 && <ColorField label="Colour" value={f.color} onChange={(color) => set({ color })} />}
        {colors.length === 2 && (
          <div className="grid grid-cols-2 gap-3">
            <ColorField label="From" value={f.from} onChange={(from) => set({ from })} />
            <ColorField label="To" value={f.to} onChange={(to) => set({ to })} />
          </div>
        )}
        {type === "frame" && frameType !== "image" && <NumberField label="Border width" value={f.border} onChange={(v) => set({ border: v })} />}
        <div className="grid grid-cols-2 gap-3">
          <Pick<Rarity>
            label="Rarity"
            value={f.rarity}
            onChange={(rarity) => set({ rarity })}
            options={(Object.keys(RARITIES) as Rarity[]).map((r) => [r, RARITIES[r].label])}
          />
          <NumberField label="Order" value={f.sortOrder} onChange={(sortOrder) => set({ sortOrder })} />
          {!pet && (
            <>
              <NumberField label="Price (coins)" value={f.price} onChange={(price) => set({ price })} />
              <Pick
                label="Draw pack"
                value={f.banner}
                onChange={(banner) => set({ banner })}
                options={[["all", "All packs"], ["beginner", "Starter only"], ["standard", "Permanent only"]]}
              />
            </>
          )}
        </div>
        {item && !pet && (
          <Button variant="outline" className="text-destructive" onClick={remove} disabled={busy}>
            Delete item
          </Button>
        )}
      </div>
      <DialogFooter className="flex-wrap items-center">
        <p className="min-h-5 basis-full text-[length:var(--text-meta)] text-muted-foreground sm:flex-1 sm:basis-auto" role="status">
          {problem}
        </p>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save} disabled={busy || !!problem}>
          {busy ? "Saving…" : item ? "Save" : "Add"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
