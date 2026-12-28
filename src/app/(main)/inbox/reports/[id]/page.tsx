"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ActionBar from "@/components/ActionBar";
import BanDialog from "@/components/BanDialog";
import ErrorState from "@/components/ErrorState";
import Field from "@/components/Field";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import PlayerLink from "@/components/PlayerLink";
import ReportHistory from "@/components/ReportHistory";
import Status from "@/components/Status";
import Time from "@/components/Time";
import { saved } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { reloadAttention } from "@/lib/attention";
import { useCached } from "@/lib/cache";
import { fmtDateTime } from "@/lib/format";
import { REASONS, REPORT_STATUS, type PlayerHistory } from "@/lib/reports";

interface ReportDetail {
  _id: string;
  reporter: { _id: string; name: string } | null;
  reporterName: string;
  reportedPlayer: { _id: string; name: string; deviceId?: string } | null;
  reportedPlayerName: string;
  room: { _id: string; roomId: string } | null;
  roomId: string;
  reason: string;
  details: string;
  status: string;
  adminNote: string | null;
  resolvedBy: { username: string } | null;
  resolvedAt: string | null;
  createdAt: string;
}

type Action = "dismissed" | "warned" | "banned";

const FORMS = {
  dismissed: {
    title: "Dismiss this report?",
    label: "Note (optional)",
    hint: "Only admins see this.",
    button: "Dismiss",
  },
  warned: {
    title: "Warn the player",
    label: "Message (optional)",
    hint: "Sent to the player word for word. If empty, the default Arabic warning is sent.",
    button: "Send warning",
  },
};
const DONE: Record<Action, string> = { dismissed: "Report dismissed", warned: "Warning sent", banned: "Phone banned" };
const NOTE: Record<string, string> = { warned: "Message sent to the player", banned: "Ban reason" };

export default function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, refresh } = useCached(`report:${id}`, async () => {
    const res = await api.get(`/admin/reports/${id}`);
    return res.data.data as { report: ReportDetail; history: PlayerHistory | null };
  });
  const [form, setForm] = useState<keyof typeof FORMS | null>(null);
  const [banning, setBanning] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const report = data?.report;

  const resolve = async (action: Action, adminNote: string, expiresAt?: string | null) => {
    if (!report) return false;
    setBusy(true);
    try {
      await api.put(`/admin/reports/${id}/resolve`, {
        action,
        // The player reads the ban reason, so an empty one falls back to the category, not the reporter's words
        adminNote: adminNote || (action === "banned" ? REASONS[report.reason] ?? report.reason : undefined),
        ...(expiresAt && { expiresAt }),
      });
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
    saved(DONE[action]);
    setForm(null);
    setNote("");
    reloadAttention();
    const next = await api.get("/admin/reports", { params: { status: "pending", limit: 1 } }).catch(() => null);
    const nextId = next?.data.data.reports[0]?._id;
    if (nextId && nextId !== id) router.replace(`/inbox/reports/${nextId}`);
    else refresh();
    return true;
  };

  if (error && !data) return <ErrorState title="Could not load this report" onRetry={refresh} />;

  const status = report && (REPORT_STATUS[report.status] ?? { label: report.status, tone: "grey" as const });
  const pending = report?.status === "pending";

  return (
    <>
      <PageHeader
        title={report ? REASONS[report.reason] ?? report.reason : "Report"}
        meta={report && <Time value={report.createdAt} />}
        actions={status && <Status tone={status.tone}>{status.label}</Status>}
      />
      {!report ? (
        <div className="space-y-4">
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <Panel>
            <dl className="grid grid-cols-[7rem_1fr] gap-y-2.5 text-sm">
              <dt className="text-muted-foreground">Player</dt>
              <dd>
                <PlayerLink user={report.reportedPlayer} fallback={report.reportedPlayerName} />
              </dd>
              <dt className="text-muted-foreground">Reported by</dt>
              <dd>
                <PlayerLink user={report.reporter} fallback={report.reporterName} />
              </dd>
              <dt className="text-muted-foreground">Room</dt>
              <dd className="font-mono">
                {report.room ? (
                  <Link href={`/games/rooms/${report.room._id}`} className="underline-offset-4 hover:underline">
                    {report.room.roomId}
                  </Link>
                ) : (
                  report.roomId || "–"
                )}
              </dd>
            </dl>
            {report.details && (
              <p dir="auto" className="mt-4 rounded-lg bg-muted p-3 text-sm break-words whitespace-pre-wrap">
                {report.details}
              </p>
            )}
          </Panel>

          {!pending && (
            <Panel title="What was done">
              <div className="space-y-2 text-sm">
                {report.adminNote && (
                  <div>
                    <p className="text-muted-foreground">{NOTE[report.status] ?? "Admin note"}</p>
                    <p dir="auto" className="break-words whitespace-pre-wrap">
                      {report.adminNote}
                    </p>
                  </div>
                )}
                <p className="text-muted-foreground">
                  {status!.label}
                  {report.resolvedBy && ` by ${report.resolvedBy.username}`}
                  {report.resolvedAt && `, ${fmtDateTime(report.resolvedAt)}`}
                </p>
              </div>
            </Panel>
          )}

          {data.history && (
            <Panel title="Other reports against this player">
              <ReportHistory history={data.history} empty="No other reports." />
            </Panel>
          )}

          {pending && (
            <ActionBar>
              <Button variant="outline" onClick={() => setForm("dismissed")} disabled={busy}>
                Dismiss
              </Button>
              <Button variant="outline" onClick={() => setForm("warned")} disabled={busy}>
                Warn
              </Button>
              <Button variant="destructive" onClick={() => setBanning(true)} disabled={busy}>
                Ban
              </Button>
            </ActionBar>
          )}
        </>
      )}

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{form && FORMS[form].title}</DialogTitle>
          </DialogHeader>
          <div>
            <Field label={form && FORMS[form].label} hint={form && FORMS[form].hint}>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} dir="auto" />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button onClick={() => form && resolve(form, note.trim())} disabled={busy}>
              {busy ? "Saving…" : form && FORMS[form].button}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BanDialog
        open={banning}
        onOpenChange={setBanning}
        title={<>Ban <bdi>{report?.reportedPlayerName}</bdi>&apos;s phone</>}
        reasonRequired={false}
        reasonHint={`The player sees this on the ban screen. If empty, they see "${report ? REASONS[report.reason] ?? report.reason : ""}".`}
        onBan={(b) => resolve("banned", b.reason, b.expiresAt)}
      />
    </>
  );
}
