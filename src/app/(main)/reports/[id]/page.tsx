"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import api from "@/lib/api";

interface ReportDetail {
  _id: string;
  reporter: { _id: string; name: string } | null;
  reporterName: string;
  reportedPlayer: { _id: string; name: string; deviceId?: string } | null;
  reportedPlayerName: string;
  room: { _id: string; roomId: string; status: string; createdAt: string } | null;
  roomId: string;
  reason: string;
  details: string;
  status: string;
  adminNote: string | null;
  resolvedBy: { _id: string; username: string } | null;
  resolvedAt: string | null;
  createdAt: string;
}

interface PastReport {
  _id: string;
  reporterName: string;
  reason: string;
  details: string;
  status: string;
  adminNote: string | null;
  resolvedBy: { username: string } | null;
  resolvedAt: string | null;
  banExpiresAt?: string | null;
  createdAt: string;
}

interface PlayerHistory {
  counts: { total: number; pending: number; dismissed: number; warned: number; banned: number };
  reporterCount: number;
  activeBan: {
    reason: string;
    bannedAt: string;
    expiresAt: string | null;
    bannedBy: string | null;
  } | null;
  reports: PastReport[];
}

const reasonLabels: Record<string, string> = {
  inappropriate_language: "Inappropriate Language",
  cheating: "Cheating",
  harassment: "Harassment",
  inappropriate_name: "Inappropriate Name",
  other: "Other",
};

const noteFields: Record<string, { label: string; placeholder: string; hint: string }> = {
  warned: {
    label: "Message to the player (optional)",
    placeholder: "Write the warning the player will read...",
    hint: "Sent to the player word for word. If empty, a default Arabic warning is sent.",
  },
  banned: {
    label: "Ban reason (optional)",
    placeholder: "Why is this device banned?",
    hint: "Shown to the player on the ban screen. If empty, only the report reason is shown, such as \"Harassment\".",
  },
};
const internalNote = {
  label: "Admin Note (optional)",
  placeholder: "Add a note...",
  hint: "Only admins see this.",
};

const savedNoteLabels: Record<string, string> = {
  warned: "Message sent to the player",
  banned: "Ban reason",
};

const formatDate = (d: string) => new Date(d).toLocaleString();

export default function ReportDetailPage() {
  const { id } = useParams();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [history, setHistory] = useState<PlayerHistory | null>(null);
  const [action, setAction] = useState<string>("");
  const [adminNote, setAdminNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showBanDialog, setShowBanDialog] = useState(false);
  const [banExpiresAt, setBanExpiresAt] = useState(""); // "" = permanent (ISO string when a preset is chosen)

  const fetchReport = useCallback(async () => {
    try {
      const { data } = await api.get(`/admin/reports/${id}`);
      setReport(data.data.report);
      setHistory(data.data.history ?? null);
    } catch {
      /* handled by interceptor */
    }
  }, [id]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleResolve = async () => {
    if (!action) return;

    // If banning, show confirmation dialog first
    if (action === "banned" && !showBanDialog) {
      setShowBanDialog(true);
      return;
    }

    // The player sees the ban reason, so never fall back to the reporter's own words.
    const defaultNote =
      action === "banned" && report ? reasonLabels[report.reason] || report.reason : undefined;

    setShowBanDialog(false);
    setSubmitting(true);
    try {
      await api.put(`/admin/reports/${id}/resolve`, {
        action,
        adminNote: adminNote.trim() || defaultNote,
        ...(action === "banned" && banExpiresAt ? { expiresAt: banExpiresAt } : {}),
      });
      await fetchReport();
      setAction("");
      setAdminNote("");
      setBanExpiresAt("");
    } catch {
      /* handled by interceptor */
    } finally {
      setSubmitting(false);
    }
  };

  const statusColor = (s: string) => {
    if (s === "pending") return "secondary" as const;
    if (s === "dismissed") return "outline" as const;
    if (s === "warned") return "default" as const;
    if (s === "banned") return "destructive" as const;
    return "outline" as const;
  };

  const noteField = noteFields[action] ?? internalNote;

  return (
    <>
      <PageHeader
        title={report ? `Report: ${reasonLabels[report.reason] || report.reason}` : "Report"}
        backHref="/reports"
        backLabel="Back to Reports"
        actions={
          report ? (
            <Badge variant={statusColor(report.status)}>{report.status}</Badge>
          ) : null
        }
      />
      {!report ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <>
          {/* Info Card */}
          <Card className="mb-6">
            <CardContent className="space-y-4 pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground mb-1">Reporter</p>
                  {report.reporter ? (
                    <Link
                      href={`/players/${report.reporter._id}`}
                      className="text-primary hover:underline font-medium"
                    >
                      {report.reporter.name}
                    </Link>
                  ) : (
                    <p>{report.reporterName}</p>
                  )}
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Reported Player</p>
                  {report.reportedPlayer ? (
                    <Link
                      href={`/players/${report.reportedPlayer._id}`}
                      className="text-primary hover:underline font-medium"
                    >
                      {report.reportedPlayer.name}
                    </Link>
                  ) : (
                    <p>{report.reportedPlayerName}</p>
                  )}
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Game Room</p>
                  {report.room ? (
                    <Link
                      href={`/games/${report.room._id}`}
                      className="text-primary hover:underline font-medium"
                    >
                      {report.room.roomId}
                    </Link>
                  ) : (
                    <p>{report.roomId}</p>
                  )}
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Date</p>
                  <p>{new Date(report.createdAt).toLocaleString()}</p>
                </div>
              </div>

              {report.details && (
                <div>
                  <p className="text-muted-foreground text-sm mb-1">Details</p>
                  <div className="bg-muted p-4 rounded-lg">
                    <p className="whitespace-pre-wrap">{report.details}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {history && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-base">Player History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {[
                    ["Other reports", history.counts.total],
                    ["Different reporters", history.reporterCount],
                    ["Warnings", history.counts.warned],
                    ["Bans", history.counts.banned],
                    ["Dismissed", history.counts.dismissed],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-muted-foreground mb-1">{label}</p>
                      <p className="text-xl font-semibold">{value}</p>
                    </div>
                  ))}
                </div>

                {history.activeBan && (
                  <div className="rounded-lg border border-destructive p-4 space-y-1">
                    <p className="font-medium">
                      Device is banned now:{" "}
                      {history.activeBan.expiresAt
                        ? `until ${formatDate(history.activeBan.expiresAt)}`
                        : "permanent"}
                    </p>
                    <p className="whitespace-pre-wrap break-words">{history.activeBan.reason}</p>
                    <p className="text-muted-foreground">
                      Since {formatDate(history.activeBan.bannedAt)}
                      {history.activeBan.bannedBy && ` by ${history.activeBan.bannedBy}`}
                    </p>
                  </div>
                )}

                {history.reports.length === 0 ? (
                  <p className="text-muted-foreground">No other reports against this player.</p>
                ) : (
                  <ul className="divide-y max-h-96 overflow-y-auto">
                    {history.reports.map((r) => (
                      <li key={r._id} className="py-3 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={statusColor(r.status)}>{r.status}</Badge>
                          <Link
                            href={`/reports/${r._id}`}
                            className="text-primary hover:underline font-medium"
                          >
                            {reasonLabels[r.reason] || r.reason}
                          </Link>
                          <span className="text-muted-foreground">
                            {formatDate(r.createdAt)} · by {r.reporterName || "unknown"}
                          </span>
                        </div>
                        {r.details && (
                          <p className="whitespace-pre-wrap break-words">{r.details}</p>
                        )}
                        {r.status === "banned" && r.banExpiresAt !== undefined && (
                          <p className="text-muted-foreground">
                            Ban length:{" "}
                            {r.banExpiresAt ? `until ${formatDate(r.banExpiresAt)}` : "permanent"}
                          </p>
                        )}
                        {r.adminNote && (
                          <p className="text-muted-foreground whitespace-pre-wrap break-words">
                            {savedNoteLabels[r.status] || "Admin note"}: {r.adminNote}
                          </p>
                        )}
                        {r.resolvedAt && (
                          <p className="text-muted-foreground">
                            Resolved {formatDate(r.resolvedAt)}
                            {r.resolvedBy && ` by ${r.resolvedBy.username}`}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {history.counts.total > history.reports.length && (
                  <p className="text-muted-foreground">
                    Showing the latest {history.reports.length} of {history.counts.total}.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Action or Resolution Card */}
          {report.status === "pending" ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Take Action</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">Action</label>
                  <Select value={action} onValueChange={setAction}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select action..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dismissed">Dismiss</SelectItem>
                      <SelectItem value="warned">Warn Player</SelectItem>
                      <SelectItem value="banned">Ban Player Device</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">
                    {noteField.label}
                  </label>
                  <Textarea
                    placeholder={noteField.placeholder}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">{noteField.hint}</p>
                </div>
                <Button
                  onClick={handleResolve}
                  disabled={submitting || !action}
                  variant={action === "banned" ? "destructive" : "default"}
                >
                  {submitting ? "Submitting..." : "Submit"}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Resolution</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Action Taken</p>
                  <Badge variant={statusColor(report.status)}>{report.status}</Badge>
                </div>
                {report.adminNote && (
                  <div>
                    <p className="text-muted-foreground">
                      {savedNoteLabels[report.status] || "Admin Note"}
                    </p>
                    <p className="whitespace-pre-wrap">{report.adminNote}</p>
                  </div>
                )}
                {report.resolvedBy && (
                  <div>
                    <p className="text-muted-foreground">Resolved By</p>
                    <p>{report.resolvedBy.username}</p>
                  </div>
                )}
                {report.resolvedAt && (
                  <div>
                    <p className="text-muted-foreground">Resolved At</p>
                    <p>{new Date(report.resolvedAt).toLocaleString()}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Ban Confirmation Dialog */}
      <Dialog open={showBanDialog} onOpenChange={setShowBanDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{banExpiresAt ? "Confirm Temporary Block" : "Confirm Device Ban"}</DialogTitle>
            <DialogDescription>
              {banExpiresAt
                ? "This will temporarily block the reported player's device until the chosen time. It is lifted automatically after expiry, or can be reversed earlier from the Bans page."
                : "This will permanently ban the reported player's device. They will not be able to register or play on this device anymore. This action can be reversed from the Bans page."}
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <label className="text-sm font-medium mb-1.5 block">Duration</label>
            <Select
              value={banExpiresAt === "" ? "permanent" : banExpiresAt}
              onValueChange={(v) => {
                if (v === "permanent") return setBanExpiresAt("");
                const d = new Date();
                d.setDate(d.getDate() + Number(v));
                setBanExpiresAt(d.toISOString());
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select duration..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="permanent">Permanent</SelectItem>
                <SelectItem value="1">1 day</SelectItem>
                <SelectItem value="3">3 days</SelectItem>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="30">30 days</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              Permanent blocks the device until manually unbanned.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBanDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleResolve} disabled={submitting}>
              {submitting ? "Submitting..." : banExpiresAt ? "Confirm Block" : "Confirm Ban"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
