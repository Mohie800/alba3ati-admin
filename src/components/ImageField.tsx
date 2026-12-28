"use client";

import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/Toaster";
import { mediaUrl } from "@/lib/api";

const MAX_MB = 5;

/** A picked picture and the address to preview it with */
export function useImage(current: string | null | undefined) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  return {
    file,
    removed,
    src: preview ?? (current && !removed ? mediaUrl(current) : null),
    pick: (f: File) => {
      if (f.size > MAX_MB * 1024 * 1024) return toast({ message: `The picture must be under ${MAX_MB} MB` });
      setFile(f);
      setPreview(URL.createObjectURL(f));
      setRemoved(false);
    },
    remove: () => {
      setFile(null);
      setPreview(null);
      setRemoved(true);
    },
  };
}

export default function ImageField({
  label,
  hint,
  image,
  optional,
}: {
  label: string;
  hint?: string;
  image: ReturnType<typeof useImage>;
  optional?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex gap-2">
        <Button asChild variant="outline">
          <label className="cursor-pointer has-focus-visible:ring-2">
            <ImagePlus size={16} />
            {image.src ? "Change picture" : "Choose picture"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) image.pick(f);
                e.target.value = "";
              }}
            />
          </label>
        </Button>
        {optional && image.src && (
          <Button type="button" variant="ghost" onClick={image.remove}>
            Remove
          </Button>
        )}
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
