import api from "@/lib/api";
import { setCached, useCached } from "@/lib/cache";

export const PLATFORMS = ["whatsapp", "facebook", "telegram", "discord"] as const;
export type Platform = (typeof PLATFORMS)[number];

export interface AppSettings {
  authMode?: "off" | "soft" | "enforce";
  draws?: { enabled: boolean; directBuy: boolean; giftEnabled?: boolean; starterEndsAt?: string | null };
  petPromo?: { itemId: string; startsAt: string | null; endsAt: string | null };
  forceUpdate: boolean;
  minVersion: string;
  updateMessage: string;
  playStoreUrl: string;
  appStoreUrl: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  onlineRolesFree?: boolean;
  coinRewards: { gameComplete: number; gameWin: number; adReward: number; maxAdsPerDay: number; adRewardSource?: "client" | "ssv" };
  referral?: { enabled: boolean; referrerReward: number; refereeReward: number; maxPerReferrer: number };
  weeklyLeaderboard?: { enabled: boolean; firstReward: number; secondReward: number; thirdReward: number };
  publicRoomPush?: { enabled: boolean; minPlayers: number; cooldownMinutes: number; fromHour: number; toHour: number; audience: "all" | "new" };
  communityLinks: { enabled: boolean } & Record<Platform, { url: string; enabled: boolean }>;
  updatedAt: string;
}

/** Fills the forms' space while the settings load. Never saved. */
export const BLANK_SETTINGS: AppSettings = {
  forceUpdate: false,
  minVersion: "",
  updateMessage: "",
  playStoreUrl: "",
  appStoreUrl: "",
  maintenanceMode: false,
  maintenanceMessage: "",
  coinRewards: { gameComplete: 0, gameWin: 0, adReward: 0, maxAdsPerDay: 0 },
  publicRoomPush: { enabled: false, minPlayers: 0, cooldownMinutes: 0, fromHour: 0, toHour: 0, audience: "all" },
  communityLinks: Object.assign({ enabled: false }, ...PLATFORMS.map((p) => ({ [p]: { url: "", enabled: false } }))),
  updatedAt: "",
};

const KEY = "app-settings";

export const useSettings = () =>
  useCached(KEY, async () => {
    const { data } = await api.get("/admin/app-settings");
    return data.data as AppSettings;
  });

/** Sends only the given fields; the server keeps the rest */
export async function saveSettings(body: Record<string, unknown>) {
  const { data } = await api.put("/admin/app-settings", body);
  setCached<AppSettings>(KEY, data.data);
}

export const isUrl = (url: string) => {
  try {
    return /^https?:$/.test(new URL(url).protocol);
  } catch {
    return false;
  }
};
