import type { Presence } from "@/components/Presence";

export interface Player {
  _id: string;
  name: string;
  email: string | null;
  authProvider: "guest" | "google" | "apple";
  profilePicture: string | null;
  deviceId: string | null;
  createdAt: string;
  frame: string | null;
  coins: number;
  referralCode?: string;
  referralStatus?: "pending" | "rewarded" | null;
  stats?: {
    gamesPlayed: number;
    gamesWon: number;
    gamesLost: number;
    gamesDraw: number;
    totalKills: number;
    totalNightsSurvived: number;
    currentWinStreak: number;
    bestWinStreak: number;
  };
}

export interface PlayerDetail {
  player: Player;
  deviceBanned: boolean;
  ban: { reason: string; bannedAt: string; expiresAt: string | null } | null;
  presence: Presence;
  referral: {
    referrer: { _id: string; name: string } | null;
    referred: { _id: string; name: string; createdAt: string; referralStatus: "pending" | "rewarded" }[];
  };
}

export interface Transaction {
  _id: string;
  amount: number;
  balance: number;
  type: string;
  meta?: { role?: "referrer" | "referee"; reason?: string; cards?: Record<string, number> } | null;
  createdAt: string;
}

const COIN_TYPES: Record<string, string> = {
  game_complete: "Game finished",
  game_win: "Game won",
  ad_reward: "Watched an ad",
  shop_purchase: "Store purchase",
  role_purchase: "Role purchase",
  admin_adjust: "Changed by admin",
  referral_bonus: "Invite reward",
  weekly_reward: "Weekly prize",
  level_up: "Level up",
  draw: "Store draw",
};
export const coinType = (type: string) => {
  const text = type.replace(/_/g, " ");
  return COIN_TYPES[type] ?? text[0].toUpperCase() + text.slice(1);
};
export const coinTypeOptions = Object.entries(COIN_TYPES).map(([value, label]) => ({ value, label }));
