import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export type UserRef = { _id: string; name: string } | null;

export interface SuspectRow {
  _id: string;
  user: UserRef;
  farmed: number;
  wins: number;
  rank: number | null;
  winsAfter: number;
  rankAfter: number | null;
}

export interface FlaggedGame {
  _id: string;
  roomId: string;
  gameNumber: number;
  reason: "oneSided" | "sacrifice" | "quick";
  result: string;
  rounds: number;
  endedAt: string;
  seconds: number | null;
  dealtBy: UserRef;
  firstNight: { hits: number; attacks: number };
  players: {
    user: UserRef;
    roleId: string | null;
    outcome: "win" | "loss" | "draw";
    status: string;
    leftMidGame: boolean;
  }[];
  actions: { round: number; type: string; player: UserRef; target: UserRef; target2: UserRef; at: string }[];
}

export interface Group {
  _id: string;
  games: FlaggedGame[];
}

export interface Report {
  week: string;
  startsAt: string;
  endsAt: string;
  recordsFrom: string | null;
  checked: number;
  players: SuspectRow[];
  groups: Group[];
}

const REASONS = {
  oneSided: { label: "One-sided setup", cls: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30" },
  sacrifice: { label: "Sacrifice", cls: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30" },
  quick: { label: "Repeated quick win", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
};

export const ReasonBadge = ({ reason }: { reason: FlaggedGame["reason"] }) => (
  <Badge className={`border ${REASONS[reason].cls}`}>{REASONS[reason].label}</Badge>
);

export const RESULTS: Record<string, string> = {
  "0": "Draw",
  "1": "Ba3ati won",
  "2": "Village won",
  "3": "Abu Janzeer won",
};

export const ACTIONS: Record<string, string> = {
  ba3atiKill: "attacked",
  kabeerKill: "attacked",
  damazeenKill: "attacked",
  ballahKill: "attacked",
  abuJanzeerKill: "attacked",
  al3omdaProtect: "protected",
  damazeenProtect: "used their protection",
  kashifReveal: "revealed",
  kabeerConvert: "converted",
  jenabuCompare: "compared",
  wadAlzalatSplash: "splashed",
  skip: "skipped",
};

export const PlayerLink = ({ user }: { user: UserRef }) =>
  user ? (
    <Link href={`/players/${user._id}`} className="hover:underline text-primary font-medium">
      <bdi>{user.name}</bdi>
    </Link>
  ) : (
    <span className="text-muted-foreground italic">Deleted</span>
  );

const TZ = "Africa/Khartoum";

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });

export const fmtClock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: TZ });

export const fmtLength = (s: number | null) =>
  s === null ? "—" : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;

const DAY = 24 * 60 * 60 * 1000;

/** This week plus the 7 before it, keyed by their Saturday in Khartoum. */
export function weekOptions() {
  const today = new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: TZ })}T00:00:00Z`);
  const saturday = today.getTime() - ((today.getUTCDay() + 1) % 7) * DAY;
  const day = (t: number) =>
    new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
  return Array.from({ length: 8 }, (_, i) => {
    const start = saturday - i * 7 * DAY;
    return {
      value: i ? new Date(start).toISOString().slice(0, 10) : "current",
      label: `${day(start)} – ${day(start + 6 * DAY)}${i ? "" : " (now)"}`,
    };
  });
}
