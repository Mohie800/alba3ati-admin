"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface Question {
  title: React.ReactNode;
  body?: React.ReactNode;
  confirm: string;
  destructive?: boolean;
}

let ask: ((q: Question, answer: (ok: boolean) => void) => void) | null = null;

/** Asks before something that can't be undone: `if (!(await confirmAction({...}))) return;` */
export const confirmAction = (q: Question) =>
  new Promise<boolean>((resolve) => (ask ? ask(q, resolve) : resolve(false)));

export function ConfirmHost() {
  const [open, setOpen] = useState(false);
  const [item, setItem] = useState<{ q: Question; answer: (ok: boolean) => void } | null>(null);

  useEffect(() => {
    ask = (q, answer) => {
      setItem({ q, answer });
      setOpen(true);
    };
    return () => {
      ask = null;
    };
  }, []);

  const close = (ok: boolean) => {
    item?.answer(ok);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close(false)}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}>
        <DialogHeader className="pr-5 pb-4">
          <DialogTitle>{item?.q.title}</DialogTitle>
          {item?.q.body && (
            <DialogDescription asChild>
              <div>{item.q.body}</div>
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button variant={item?.q.destructive ? "destructive" : "default"} onClick={() => close(true)}>
            {item?.q.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
