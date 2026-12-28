import Link from "next/link";
import Status from "@/components/Status";
import Time from "@/components/Time";
import { fmtDateTime } from "@/lib/format";
import { REASONS, REPORT_STATUS, type PlayerHistory } from "@/lib/reports";

const NOTE: Record<string, string> = { warned: "Message sent", banned: "Ban reason" };

/** Counts, the active ban and past reports of one player */
export default function ReportHistory({ history, empty }: { history: PlayerHistory; empty: string }) {
  const { counts, activeBan, reports } = history;
  return (
    <div className="space-y-4 text-sm">
      <dl className="grid grid-cols-4 gap-2 text-center">
        {[
          ["Reports", counts.total],
          ["Reporters", history.reporterCount],
          ["Warnings", counts.warned],
          ["Bans", counts.banned],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {activeBan && (
        <div className="space-y-1 rounded-lg border border-red-500/40 bg-red-500/5 p-3">
          <p className="font-medium">
            Phone banned {activeBan.expiresAt ? `until ${fmtDateTime(activeBan.expiresAt)}` : "permanently"}
          </p>
          <p dir="auto" className="break-words whitespace-pre-wrap">
            {activeBan.reason}
          </p>
          <p className="text-muted-foreground">
            Since {fmtDateTime(activeBan.bannedAt)}
            {activeBan.bannedBy && ` by ${activeBan.bannedBy}`}
          </p>
        </div>
      )}
      {reports.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y">
          {reports.map((r) => {
            const status = REPORT_STATUS[r.status] ?? { label: r.status, tone: "grey" as const };
            return (
              <li key={r._id} className="py-3 first:pt-0 last:pb-0">
                <Link href={`/inbox/reports/${r._id}`} className="block space-y-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-medium">{REASONS[r.reason] ?? r.reason}</span>
                    <Status tone={status.tone}>{status.label}</Status>
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    <Time value={r.createdAt} /> by <bdi>{r.reporterName || "unknown"}</bdi>
                  </span>
                  {r.details && (
                    <span dir="auto" className="block break-words whitespace-pre-wrap">
                      {r.details}
                    </span>
                  )}
                  {r.adminNote && (
                    <span className="block break-words whitespace-pre-wrap text-muted-foreground">
                      {NOTE[r.status] ?? "Admin note"}: <bdi>{r.adminNote}</bdi>
                    </span>
                  )}
                  {r.status === "banned" && r.banExpiresAt !== undefined && (
                    <span className="block text-xs text-muted-foreground">
                      {r.banExpiresAt ? `Until ${fmtDateTime(r.banExpiresAt)}` : "Permanent"}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {counts.total > reports.length && (
        <p className="text-xs text-muted-foreground">
          The latest {reports.length} of {counts.total}
        </p>
      )}
    </div>
  );
}
