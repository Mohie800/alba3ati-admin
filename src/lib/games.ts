import type { UserRef } from "@/components/PlayerLink";

export interface GameInfo {
  _id: string;
  roomId: string;
  gameNumber: number;
  result: string;
  rounds: number;
  endedBy: "vote" | "night" | "kill" | "chores" | "left" | null;
  endedAt: string;
  seconds: number | null;
  dealtBy: UserRef;
  firstNight: { hits: number; attacks: number };
  firstVote: { votes: number; hits: number; self: number };
  players: {
    user: UserRef;
    roleId: string | null;
    endRoleId: string | null;
    outcome: "win" | "loss" | "draw";
    status: string;
    kills: number;
    leftMidGame: boolean;
    phone: number | null;
  }[];
  actions: { round: number; type: string; player: UserRef; target: UserRef; target2: UserRef; at: string }[];
}

export const RESULTS: Record<string, string> = {
  "0": "Draw",
  "1": "Ba3ati won",
  "2": "Village won",
  "3": "Abu Janzeer won",
};

export const ENDINGS: Record<string, string> = {
  vote: "by vote",
  night: "at night",
  kill: "by a kill",
  chores: "by finishing chores",
  left: "after a player left",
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
  hellaKill: "killed",
  hellaKillBlocked: "tried to kill (shielded)",
  hellaShield: "shielded",
  hellaBody: "found the body of",
  hellaDrum: "called a meeting with the drum",
  vote: "voted for",
  voteSkip: "skipped the vote",
};

export const fmtLength = (s: number | null) =>
  s === null ? "–" : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;

export const TYPES: Record<string, string> = { quick: "Quick play", public: "Public", private: "Private" };

export const OUTCOMES: Record<string, string> = { win: "Win", loss: "Loss", draw: "Draw" };

export const modeName = (mode?: string | null) => (mode === "hella" ? "الحلة" : "Classic");

export const PHASES: Record<string, string> = {
  lobby: "Lobby",
  roleSetup: "Choosing roles",
  walk: "Walking",
  meeting: "Meeting",
  night: "Night",
  nightResults: "Night results",
  discussion: "Discussion",
  voting: "Voting",
  voteResults: "Vote results",
  gameOver: "Game over",
  rematch: "Rematch",
};
