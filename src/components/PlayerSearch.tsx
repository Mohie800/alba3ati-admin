"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PresenceDot, type Presence } from "@/components/Presence";
import Status from "@/components/Status";
import api from "@/lib/api";
import { num } from "@/lib/format";

interface Hit {
  _id: string;
  name: string;
  email: string | null;
  coins: number;
  isBanned?: boolean;
  presence?: Presence;
}

/** Finds a player from any page */
export default function PlayerSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ q: string; hits: Hit[]; failed?: boolean }>({ q: "", hits: [] });
  const q = text.trim();

  useEffect(() => {
    if (!open || !q) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/admin/players", { params: { search: q, limit: 15 } });
        if (!stale) setResult({ q, hits: data.data.players });
      } catch {
        if (!stale) setResult({ q, hits: [], failed: true });
      }
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [open, q]);

  const message = !q
    ? "Type a name, email, device ID or invite code"
    : result.q !== q
      ? "Searching…"
      : result.failed
        ? "Search failed. Try again."
        : result.hits.length === 0
          ? "No players found"
          : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent form aria-describedby={undefined} className="sm:top-24 sm:h-[32rem] sm:translate-y-0">
        <DialogHeader className="pb-1">
          <DialogTitle>Find a player</DialogTitle>
        </DialogHeader>
        <div className="flex flex-1 flex-col">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Name, email, device or code"
              className="pl-9"
              aria-label="Find a player"
            />
          </div>
          <p className="my-2 h-5 text-xs text-muted-foreground" role="status">
            {message}
          </p>
          {q && (
            <ul className="-mx-2">
              {result.hits.map((p) => (
                <li key={p._id}>
                  <button
                    type="button"
                    className="flex min-h-12 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-accent"
                    onClick={() => {
                      onOpenChange(false);
                      router.push(`/players/${p._id}`);
                    }}
                  >
                    <PresenceDot presence={p.presence} />
                    <span className="min-w-0 flex-1">
                      <bdi className="block truncate text-sm font-medium">{p.name}</bdi>
                      {p.email && <span className="block truncate text-xs text-muted-foreground">{p.email}</span>}
                    </span>
                    {p.isBanned && <Status tone="red">Banned</Status>}
                    <span className="text-xs text-muted-foreground tabular-nums">{num(p.coins)} coins</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
