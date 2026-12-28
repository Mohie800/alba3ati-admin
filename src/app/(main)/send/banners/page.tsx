"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { confirmAction } from "@/components/Confirm";
import Field from "@/components/Field";
import ImageField, { useImage } from "@/components/ImageField";
import List, { type Column } from "@/components/List";
import { SwitchRow } from "@/components/SettingsForm";
import Status from "@/components/Status";
import Thumb from "@/components/Thumb";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import api, { UPLOAD } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { isUrl } from "@/lib/settings";
import { useList } from "@/lib/useList";
import { useListParams } from "@/lib/useListParams";

interface Banner {
  _id: string;
  title: string;
  imageUrl: string;
  link: string | null;
  isActive: boolean;
  createdAt: string;
}

const State = ({ b }: { b: Banner }) => (b.isActive ? <Status tone="green">On</Status> : <Status tone="grey">Off</Status>);

const columns: Column<Banner>[] = [
  { key: "image", label: "", className: "w-20", render: (b) => <Thumb src={b.imageUrl} /> },
  { key: "title", label: "Banner", render: (b) => <bdi className="font-medium">{b.title}</bdi> },
  { key: "link", label: "Link", render: (b) => <span className="block max-w-72 truncate">{b.link || "–"}</span> },
  { key: "state", label: "Status", render: (b) => <State b={b} /> },
  { key: "date", label: "Added", render: (b) => fmtDate(b.createdAt) },
];

function BannerForm({ banner, onClose, onSaved }: { banner: Banner | null; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(banner?.title ?? "");
  const [link, setLink] = useState(banner?.link ?? "");
  const [isActive, setIsActive] = useState(banner?.isActive ?? true);
  const image = useImage(banner?.imageUrl);
  const [busy, setBusy] = useState(false);
  const problem =
    (!image.src && "Choose a picture") || (!title.trim() && "Add a title") || (link.trim() && !isUrl(link.trim()) && "The link must start with https://");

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
      form.append("title", title.trim());
      form.append("link", link.trim());
      form.append("isActive", String(isActive));
      if (image.file) form.append("image", image.file);
      return banner ? api.put(`/admin/ads/${banner._id}`, form, UPLOAD) : api.post("/admin/ads", form, UPLOAD);
    }, banner ? "Saved" : "Banner created");

  const remove = async () => {
    const ok = await confirmAction({ title: "Delete this banner?", body: "This can't be undone.", confirm: "Delete", destructive: true });
    if (ok) run(() => api.delete(`/admin/ads/${banner?._id}`), "Banner deleted");
  };

  return (
    <DialogContent form aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>{banner ? "Edit banner" : "New banner"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        {image.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.src} alt="" className="h-40 w-full rounded-lg border object-cover" />
        ) : (
          <div className="h-40 rounded-lg border border-dashed" />
        )}
        <ImageField label="Picture" image={image} />
        <Field label="Title">
          <Input dir="auto" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Link (optional)">
          <Input type="url" inputMode="url" autoCapitalize="none" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
        </Field>
        <SwitchRow label="On" checked={isActive} onChange={setIsActive} />
        {banner && (
          <Button variant="outline" className="text-destructive" onClick={remove} disabled={busy}>
            Delete banner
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
          {busy ? "Saving…" : banner ? "Save" : "Create"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export default function BannersPage() {
  const { params, set } = useListParams({ page: "1" });
  const list = useList<Banner>("/admin/ads", "ads", params);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<{ key: number; banner: Banner | null }>({ key: 0, banner: null });
  const edit = (banner: Banner | null) => {
    setEditing((e) => ({ key: e.key + 1, banner }));
    setOpen(true);
  };

  return (
    <>
      <List
        list={list}
        columns={columns}
        onOpen={edit}
        card={(b) => (
          <div className="flex items-center gap-3">
            <Thumb src={b.imageUrl} />
            <div className="min-w-0 flex-1">
              <bdi className="block truncate text-sm font-medium">{b.title}</bdi>
              <p className="truncate text-[length:var(--text-meta)] text-muted-foreground">{b.link || "No link"}</p>
            </div>
            <State b={b} />
          </div>
        )}
        noun={["banner", "banners"]}
        empty="No banners yet"
        onPage={(p) => set({ page: String(p) })}
        actions={
          <Button size="sm" onClick={() => edit(null)}>
            <Plus size={16} />
            New banner
          </Button>
        }
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <BannerForm key={editing.key} banner={editing.banner} onClose={() => setOpen(false)} onSaved={list.reload} />
      </Dialog>
    </>
  );
}
