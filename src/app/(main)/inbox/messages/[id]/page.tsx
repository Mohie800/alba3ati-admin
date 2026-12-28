"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Mail, MessageCircle, Trash2 } from "lucide-react";
import ErrorState from "@/components/ErrorState";
import Field from "@/components/Field";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import PlayerLink from "@/components/PlayerLink";
import Time from "@/components/Time";
import { confirmAction } from "@/components/Confirm";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { reloadAttention } from "@/lib/attention";
import { setCached, useCached } from "@/lib/cache";
import { fmtDateTime } from "@/lib/format";
import { MessageStatus } from "../shared";

interface Message {
  _id: string;
  player: string | null;
  playerName: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  source: "app" | "landing";
  status: string;
  adminResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
}

interface SavedReply {
  _id: string;
  title: string;
  body: string;
}

/** wa.me wants the full number in digits; a local Sudanese number starts with 0 */
function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) return `249${digits.slice(1)}`;
  return digits;
}

export default function MessagePage() {
  const { id } = useParams<{ id: string }>();
  const key = `message:${id}`;
  const { data: m, error, refresh } = useCached(key, async () => {
    const res = await api.get(`/admin/contacts/${id}`);
    return res.data.data.contact as Message;
  });
  const { data: replies = [], refresh: refreshReplies } = useCached("saved-replies", async () => {
    const res = await api.get("/admin/saved-replies");
    return res.data.data.replies as SavedReply[];
  });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState(false);
  const [title, setTitle] = useState("");
  const loaded = !!m;

  // Opening a new message marks it read on the server
  useEffect(() => {
    if (loaded) reloadAttention();
  }, [loaded]);

  const record = async () => {
    setBusy(true);
    try {
      const { data } = await api.put(`/admin/contacts/${id}/respond`, { response: text.trim() });
      setCached(key, data.data.contact as Message);
      setText("");
      reloadAttention();
      return true;
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveReply = async () => {
    try {
      await api.post("/admin/saved-replies", { title: title.trim(), body: text.trim() });
      saved("Reply saved");
      setNaming(false);
      setTitle("");
      refreshReplies();
    } catch {
      /* shown as a toast */
    }
  };

  const removeReply = async (r: SavedReply) => {
    if (!(await confirmAction({ title: `Delete "${r.title}"?`, confirm: "Delete", destructive: true }))) return;
    try {
      await api.delete(`/admin/saved-replies/${r._id}`);
      refreshReplies();
    } catch {
      /* shown as a toast */
    }
  };

  if (error && !m) return <ErrorState title="Could not load this message" onRetry={refresh} />;
  const website = m?.source === "landing";
  const body = encodeURIComponent(text.trim());

  return (
    <>
      <PageHeader
        title={m ? <bdi>{m.subject}</bdi> : "Message"}
        meta={
          m && (
            <>
              {website ? "Website" : "App"} · <Time value={m.createdAt} />
            </>
          )
        }
        actions={m && <MessageStatus status={m.status} />}
      />
      {!m ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : (
        <>
          <Panel>
            <p className="text-sm">
              <PlayerLink user={m.player ? { _id: m.player, name: m.playerName } : null} fallback={m.playerName} />
            </p>
            {(m.email || m.phone) && (
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                {m.email && <span className="break-all">{m.email}</span>}
                {m.phone && <span dir="ltr">{m.phone}</span>}
              </p>
            )}
            <p dir="auto" className="mt-3 rounded-lg bg-muted p-3 text-sm break-words whitespace-pre-wrap">
              {m.message}
            </p>
          </Panel>

          {m.adminResponse ? (
            <Panel title="Your answer">
              <p dir="auto" className="text-sm break-words whitespace-pre-wrap">
                {m.adminResponse}
              </p>
              <p className="mt-3 text-xs text-muted-foreground">{fmtDateTime(m.respondedAt!)}</p>
            </Panel>
          ) : (
            <Panel title="Answer">
              {replies.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {replies.map((r) => (
                    <span key={r._id} className="inline-flex items-center rounded-md border">
                      <button type="button" onClick={() => setText(r.body)} className="h-11 px-3 text-sm md:h-8">
                        <bdi>{r.title}</bdi>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeReply(r)}
                        aria-label={`Delete ${r.title}`}
                        className="flex h-11 w-11 items-center justify-center border-l text-muted-foreground hover:text-destructive md:h-8 md:w-8"
                      >
                        <Trash2 size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <Textarea
                aria-label="Your answer"
                placeholder="Write your answer"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                dir="auto"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {website
                  ? "This person has no account, so nothing is sent from here. Open email or WhatsApp with your text, then send it there."
                  : m.player
                    ? "The player gets a notification and reads your answer in the app."
                    : "This message has no player account, so the answer is only saved here."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {website ? (
                  <>
                    {m.email && (
                      <Button asChild={!!text.trim()} disabled={!text.trim()}>
                        {text.trim() ? (
                          <a
                            href={`mailto:${m.email}?subject=${encodeURIComponent(`رد: ${m.subject}`)}&body=${body}`}
                            onClick={record}
                          >
                            <Mail /> Open email
                          </a>
                        ) : (
                          <>
                            <Mail /> Open email
                          </>
                        )}
                      </Button>
                    )}
                    {m.phone && (
                      <Button asChild={!!text.trim()} disabled={!text.trim()}>
                        {text.trim() ? (
                          <a
                            href={`https://wa.me/${whatsappNumber(m.phone)}?text=${body}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={record}
                          >
                            <MessageCircle /> Open WhatsApp
                          </a>
                        ) : (
                          <>
                            <MessageCircle /> Open WhatsApp
                          </>
                        )}
                      </Button>
                    )}
                  </>
                ) : (
                  <Button
                    disabled={busy || !text.trim()}
                    onClick={async () => (await record()) && saved(m.player ? "Answer sent" : "Answer saved")}
                  >
                    {busy ? "Sending…" : m.player ? "Send answer" : "Save answer"}
                  </Button>
                )}
                <Button variant="ghost" disabled={!text.trim()} onClick={() => setNaming(true)}>
                  Save as a reply
                </Button>
              </div>
            </Panel>
          )}
        </>
      )}
      <Dialog open={naming} onOpenChange={setNaming}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Save this reply</DialogTitle>
          </DialogHeader>
          <div>
            <Field label="Name" hint="Shown on the button above the answer box.">
              <Input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} dir="auto" />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNaming(false)}>
              Cancel
            </Button>
            <Button onClick={saveReply} disabled={!title.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
