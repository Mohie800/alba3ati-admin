import type { Tone } from "@/components/Status";

export const REASONS: Record<string, string> = {
  inappropriate_language: "Bad language",
  cheating: "Cheating",
  harassment: "Harassment",
  inappropriate_name: "Bad name",
  other: "Other",
};

export const REPORT_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "amber" },
  dismissed: { label: "Dismissed", tone: "grey" },
  warned: { label: "Warned", tone: "blue" },
  banned: { label: "Banned", tone: "red" },
};

export interface PastReport {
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

export interface PlayerHistory {
  counts: { total: number; pending: number; dismissed: number; warned: number; banned: number };
  reporterCount: number;
  activeBan: { reason: string; bannedAt: string; expiresAt: string | null; bannedBy: string | null } | null;
  reports: PastReport[];
}
