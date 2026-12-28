import type { UserRef } from "@/components/PlayerLink";
import Status, { type Tone } from "@/components/Status";
import type { GameInfo } from "@/lib/games";

export type Reason = "oneSided" | "sacrifice" | "quick" | "firstNight" | "samePhone";
export type FlaggedGame = GameInfo & { reason: Reason };

export interface SuspectRow {
  _id: string;
  user: UserRef;
  farmed: number;
  wins: number;
  rank: number | null;
  winsAfter: number;
  rankAfter: number | null;
}

interface Reviewable {
  key: string;
  reviewed: boolean;
  /** Games flagged after it was reviewed */
  newSinceReview: number;
}

export interface Group extends Reviewable {
  _id: string;
  games: FlaggedGame[];
}

export interface HellaRoom extends Reviewable {
  _id: string;
  played: number;
  firstNight: number;
  ba3ati: { user: UserRef; games: number; wins: number }[];
  games: FlaggedGame[];
}

export interface Report {
  startsAt: string;
  endsAt: string;
  recordsFrom: string | null;
  checked: number;
  unreviewed: number;
  players: SuspectRow[];
  groups: Group[];
  hellaRooms: HellaRoom[];
}

const REASONS: Record<Reason, { label: string; tone: Tone }> = {
  oneSided: { label: "One-sided setup", tone: "red" },
  sacrifice: { label: "Sacrifice", tone: "orange" },
  quick: { label: "Repeated quick win", tone: "amber" },
  firstNight: { label: "Repeated first-night win", tone: "amber" },
  samePhone: { label: "Same phone", tone: "red" },
};

export const ReasonBadge = ({ reason }: { reason: Reason }) => (
  <Status tone={REASONS[reason].tone}>{REASONS[reason].label}</Status>
);


const TZ = "Africa/Khartoum";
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
