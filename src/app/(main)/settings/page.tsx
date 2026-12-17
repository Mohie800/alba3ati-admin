"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, AlertCircle, Save, RefreshCw } from "lucide-react";
import Toggle from "@/components/ui/toggle";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import api from "@/lib/api";

interface CommunityPlatform {
  url: string;
  enabled: boolean;
}

interface CommunityLinks {
  enabled: boolean;
  whatsapp: CommunityPlatform;
  facebook: CommunityPlatform;
  telegram: CommunityPlatform;
  discord: CommunityPlatform;
}

type AdRewardSource = "client" | "ssv";

interface CoinRewards {
  gameComplete: number;
  gameWin: number;
  adReward: number;
  maxAdsPerDay: number;
  adRewardSource?: AdRewardSource;
}

interface AdSsvStats {
  source: AdRewardSource;
  callbacks: Record<string, number>;
  networks: { id: string | null; n: number }[];
  clientClaims: number;
  rejectedSinceStart: number;
}

// AdMob ad source ids (the callback's ad_network); others show as the raw id.
const AD_NETWORKS: Record<string, string> = { "5450213213286189855": "AdMob" };

interface ReferralConfig {
  enabled: boolean;
  referrerReward: number;
  refereeReward: number;
  maxPerReferrer: number;
}

interface WeeklyLeaderboardConfig {
  enabled: boolean;
  firstReward: number;
  secondReward: number;
  thirdReward: number;
}

interface PublicRoomPushConfig {
  enabled: boolean;
  minPlayers: number;
  cooldownMinutes: number;
  fromHour: number;
  toHour: number;
  audience: "all" | "new";
}

type AuthMode = "off" | "soft" | "enforce";

interface AuthCounts {
  withToken: number;
  withoutToken: number;
  rejected: number;
}

interface AuthStats {
  since: string;
  http: AuthCounts;
  sockets: AuthCounts;
}

interface DrawsConfig {
  enabled: boolean;
  directBuy: boolean;
  starterEndsAt?: string | null;
  giftEnabled?: boolean;
}

// ISO ↔ the value of a datetime-local input, in the admin's local time.
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const STARTER_DAYS = 20;
const PROMO_HOURS = 24;

interface PetPromo {
  itemId: string;
  startsAt: string | null;
  endsAt: string | null;
}

interface AppSettings {
  authMode?: AuthMode;
  draws?: DrawsConfig;
  petPromo?: PetPromo;
  forceUpdate: boolean;
  minVersion: string;
  updateMessage: string;
  playStoreUrl: string;
  appStoreUrl: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  coinRewards: CoinRewards;
  referral?: ReferralConfig;
  weeklyLeaderboard?: WeeklyLeaderboardConfig;
  publicRoomPush?: PublicRoomPushConfig;
  communityLinks: CommunityLinks;
  updatedAt: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [forceUpdate, setForceUpdate] = useState(false);
  const [minVersion, setMinVersion] = useState("");
  const [updateMessage, setUpdateMessage] = useState("");
  const [playStoreUrl, setPlayStoreUrl] = useState("");
  const [appStoreUrl, setAppStoreUrl] = useState("");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [gameComplete, setGameComplete] = useState(10);
  const [gameWin, setGameWin] = useState(20);
  const [adReward, setAdReward] = useState(15);
  const [maxAdsPerDay, setMaxAdsPerDay] = useState(5);
  const [referralEnabled, setReferralEnabled] = useState(true);
  const [referrerReward, setReferrerReward] = useState(100);
  const [refereeReward, setRefereeReward] = useState(100);
  const [maxPerReferrer, setMaxPerReferrer] = useState(0);
  const [weeklyEnabled, setWeeklyEnabled] = useState(true);
  const [weeklyRewards, setWeeklyRewards] = useState([500, 300, 150]);
  const [roomPush, setRoomPush] = useState<PublicRoomPushConfig>({
    enabled: true,
    minPlayers: 3,
    cooldownMinutes: 60,
    fromHour: 12,
    toHour: 24,
    audience: "all",
  });
  const [communityEnabled, setCommunityEnabled] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [facebookUrl, setFacebookUrl] = useState("");
  const [facebookEnabled, setFacebookEnabled] = useState(false);
  const [telegramUrl, setTelegramUrl] = useState("");
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [discordUrl, setDiscordUrl] = useState("");
  const [discordEnabled, setDiscordEnabled] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>("off");
  const [authStats, setAuthStats] = useState<AuthStats | null>(null);
  const [adRewardSource, setAdRewardSource] = useState<AdRewardSource>("client");
  const [adSsv, setAdSsv] = useState<AdSsvStats | null>(null);
  const [drawsEnabled, setDrawsEnabled] = useState(false);
  const [directBuy, setDirectBuy] = useState(true);
  const [starterEndsAt, setStarterEndsAt] = useState<string | null>(null);
  const [giftEnabled, setGiftEnabled] = useState(false);
  const [promoStart, setPromoStart] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings();
    fetchAuthStats();
    fetchAdSsv();
  }, []);

  const fetchAdSsv = async () => {
    try {
      const { data } = await api.get("/admin/ad-ssv-stats");
      setAdSsv(data.data);
    } catch {
      /* handled by interceptor */
    }
  };

  const fetchAuthStats = async () => {
    try {
      const { data } = await api.get("/admin/auth-stats");
      setAuthStats(data.data);
    } catch {
      /* handled by interceptor */
    }
  };

  const fetchSettings = async () => {
    try {
      const { data } = await api.get("/admin/app-settings");
      const s = data.data;
      setSettings(s);
      setForceUpdate(s.forceUpdate);
      setMinVersion(s.minVersion);
      setUpdateMessage(s.updateMessage);
      setPlayStoreUrl(s.playStoreUrl);
      setAppStoreUrl(s.appStoreUrl);
      setMaintenanceMode(s.maintenanceMode);
      setMaintenanceMessage(s.maintenanceMessage);
      setAuthMode(s.authMode ?? "off");
      setDrawsEnabled(s.draws?.enabled ?? false);
      setDirectBuy(s.draws?.directBuy ?? true);
      setStarterEndsAt(s.draws?.starterEndsAt ?? null);
      setGiftEnabled(s.draws?.giftEnabled ?? false);
      setPromoStart(s.petPromo?.startsAt ?? null);
      const cr = s.coinRewards || {};
      setGameComplete(cr.gameComplete ?? 10);
      setGameWin(cr.gameWin ?? 20);
      setAdReward(cr.adReward ?? 15);
      setMaxAdsPerDay(cr.maxAdsPerDay ?? 5);
      setAdRewardSource(cr.adRewardSource ?? "client");
      const rf = s.referral;
      setReferralEnabled(rf?.enabled ?? true);
      setReferrerReward(rf?.referrerReward ?? 100);
      setRefereeReward(rf?.refereeReward ?? 100);
      setMaxPerReferrer(rf?.maxPerReferrer ?? 0);
      const wl = s.weeklyLeaderboard;
      setWeeklyEnabled(wl?.enabled ?? true);
      setWeeklyRewards([
        wl?.firstReward ?? 500,
        wl?.secondReward ?? 300,
        wl?.thirdReward ?? 150,
      ]);
      if (s.publicRoomPush) setRoomPush(s.publicRoomPush);
      const cl = s.communityLinks || {};
      setCommunityEnabled(cl.enabled || false);
      setWhatsappUrl(cl.whatsapp?.url || "");
      setWhatsappEnabled(cl.whatsapp?.enabled || false);
      setFacebookUrl(cl.facebook?.url || "");
      setFacebookEnabled(cl.facebook?.enabled || false);
      setTelegramUrl(cl.telegram?.url || "");
      setTelegramEnabled(cl.telegram?.enabled || false);
      setDiscordUrl(cl.discord?.url || "");
      setDiscordEnabled(cl.discord?.enabled || false);
    } catch {
      // The form now holds defaults; saving them would overwrite production.
      setSaveError("Settings didn't load. Reload the page before saving.");
    } finally {
      setLoading(false);
    }
  };

  const isValidUrl = (url: string) => {
    if (!url) return true;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const isValidVersion = (v: string) => {
    if (!v) return true;
    return /^\d+\.\d+\.\d+$/.test(v);
  };

  const handleSave = async () => {
    if (!settings) {
      setSaveError("Settings didn't load. Reload the page before saving.");
      return;
    }
    setSaveError("");

    if (minVersion && !isValidVersion(minVersion)) {
      setSaveError("Version must be in format X.Y.Z (e.g. 1.2.0)");
      return;
    }
    if (!isValidUrl(playStoreUrl)) return setSaveError("Invalid Play Store URL");
    if (!isValidUrl(appStoreUrl)) return setSaveError("Invalid App Store URL");
    if (!isValidUrl(whatsappUrl)) return setSaveError("Invalid WhatsApp URL");
    if (!isValidUrl(facebookUrl)) return setSaveError("Invalid Facebook URL");
    if (!isValidUrl(telegramUrl)) return setSaveError("Invalid Telegram URL");
    if (!isValidUrl(discordUrl)) return setSaveError("Invalid Discord URL");

    setSaving(true);
    setSaved(false);
    try {
      const { data } = await api.put("/admin/app-settings", {
        forceUpdate,
        minVersion,
        updateMessage,
        playStoreUrl,
        appStoreUrl,
        maintenanceMode,
        maintenanceMessage,
        authMode,
        draws: { enabled: drawsEnabled, directBuy, starterEndsAt, giftEnabled },
        petPromo: {
          startsAt: promoStart,
          endsAt: promoStart ? new Date(new Date(promoStart).getTime() + PROMO_HOURS * 3600000).toISOString() : null,
        },
        coinRewards: { gameComplete, gameWin, adReward, maxAdsPerDay, adRewardSource },
        referral: {
          enabled: referralEnabled,
          referrerReward,
          refereeReward,
          maxPerReferrer,
        },
        weeklyLeaderboard: {
          enabled: weeklyEnabled,
          firstReward: weeklyRewards[0],
          secondReward: weeklyRewards[1],
          thirdReward: weeklyRewards[2],
        },
        publicRoomPush: roomPush,
        communityLinks: {
          enabled: communityEnabled,
          whatsapp: { url: whatsappUrl, enabled: whatsappEnabled },
          facebook: { url: facebookUrl, enabled: facebookEnabled },
          telegram: { url: telegramUrl, enabled: telegramEnabled },
          discord: { url: discordUrl, enabled: discordEnabled },
        },
      });
      setSettings(data.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setSaveError("Failed to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="App Settings"
        description="Force updates, maintenance mode, coin rewards, and community links."
      >
        {settings && (
          <p className="text-xs text-muted-foreground">
            Last updated:{" "}
            <span className="text-foreground">
              {new Date(settings.updatedAt).toLocaleString()}
            </span>
          </p>
        )}
      </PageHeader>

      {loading ? (
        <div className="space-y-4 max-w-2xl">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-6 max-w-2xl">
          {/* Force Update */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2.5">
                    Force Update
                    <Badge variant={forceUpdate ? "destructive" : "secondary"}>
                      {forceUpdate ? "Active" : "Inactive"}
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    Users below the minimum version are forced to update.
                  </p>
                </div>
                <Toggle
                  checked={forceUpdate}
                  onChange={setForceUpdate}
                  tone="destructive"
                />
              </div>
            </CardHeader>
          </Card>

          {/* Maintenance */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2.5">
                    Maintenance Mode
                    <Badge
                      variant={maintenanceMode ? "destructive" : "secondary"}
                    >
                      {maintenanceMode ? "Active" : "Inactive"}
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    Blocks creating or joining new rooms. Existing games and
                    reconnections are unaffected.
                  </p>
                </div>
                <Toggle
                  checked={maintenanceMode}
                  onChange={setMaintenanceMode}
                  tone="destructive"
                />
              </div>
            </CardHeader>
            <CardContent>
              <label className="text-sm font-medium mb-1.5 block">
                Maintenance Message (Arabic)
              </label>
              <Textarea
                placeholder="اللعبة تحت الصيانة حالياً، يرجى المحاولة لاحقاً"
                value={maintenanceMessage}
                onChange={(e) => setMaintenanceMessage(e.target.value)}
                dir="rtl"
                rows={2}
              />
            </CardContent>
          </Card>

          {/* Store draws */}
          <Card id="draws" className="scroll-mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2.5">
                Store Draws
                <Badge variant={drawsEnabled ? "default" : "secondary"}>
                  {drawsEnabled ? "On" : "Off"}
                </Badge>
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1.5">
                The new store: packs, cards, دكان الخرد. Turn draws on only after
                the app update with the new store is out; older apps keep the
                old shop either way.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between gap-4 rounded-lg border p-3.5">
                <div>
                  <p className="text-sm font-medium">Draws</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    On: updated apps show the packs, and draws, the welcome
                    gift and دكان الخرد work. Off: updated apps show the old
                    shop.
                  </p>
                </div>
                <Toggle checked={drawsEnabled} onChange={setDrawsEnabled} />
              </div>
              <div className="flex items-start justify-between gap-4 rounded-lg border p-3.5">
                <div>
                  <p className="text-sm font-medium">Old shop sells items</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Buying frames, colours and pictures directly with coins. Turn
                    it off once draws are on, so items only come from packs.
                    Owned items are kept either way.
                  </p>
                </div>
                <Toggle checked={directBuy} onChange={setDirectBuy} />
              </div>
              <div className="flex items-start justify-between gap-4 rounded-lg border p-3.5">
                <div>
                  <p className="text-sm font-medium">Welcome gift (10 starter cards)</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    New claims only while the starter pack is open. Players who
                    already claimed keep their cards.
                  </p>
                </div>
                <Toggle checked={giftEnabled} onChange={setGiftEnabled} />
              </div>
              <div className="rounded-lg border p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">Starter pack (باقة البداية) ends</p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      The same end for every player; after it the pack is gone from the
                      store. Empty: open with no end. Press Save to apply.
                    </p>
                  </div>
                  <Badge
                    variant={starterEndsAt && new Date(starterEndsAt) <= new Date() ? "secondary" : "default"}
                    className="shrink-0"
                  >
                    {!starterEndsAt
                      ? "No end"
                      : new Date(starterEndsAt) <= new Date()
                        ? "Ended"
                        : `${Math.ceil((new Date(starterEndsAt).getTime() - Date.now()) / 86400000)} days left`}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="datetime-local"
                    className="w-auto"
                    value={toLocalInput(starterEndsAt)}
                    onChange={(e) =>
                      setStarterEndsAt(e.target.value ? new Date(e.target.value).toISOString() : null)
                    }
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStarterEndsAt(new Date(Date.now() + STARTER_DAYS * 86400000).toISOString())}
                  >
                    Start {STARTER_DAYS} days from now
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setStarterEndsAt(null)}>
                    Clear
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Free goat day */}
          <Card id="pet-promo" className="scroll-mt-6">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle>Free goat day (الغنماية)</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    Every player gets the goat in دولابك for {PROMO_HOURS} hours from the start time, and
                    can wear it in الحلة. At the start everyone gets a push; when it ends the goat comes
                    off players who don&apos;t own it. Needs the app update with دولابك and the hella pack
                    with the goat art. Press Save to apply.
                  </p>
                </div>
                <Badge
                  variant={promoStart && Date.now() < new Date(promoStart).getTime() + PROMO_HOURS * 3600000 ? "default" : "secondary"}
                  className="shrink-0"
                >
                  {(() => {
                    if (!promoStart) return "Off";
                    const start = new Date(promoStart).getTime();
                    const end = start + PROMO_HOURS * 3600000;
                    if (Date.now() < start) return "Scheduled";
                    if (Date.now() < end) return `Live, ${Math.ceil((end - Date.now()) / 3600000)}h left`;
                    return "Ended";
                  })()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="datetime-local"
                  className="w-auto"
                  value={toLocalInput(promoStart)}
                  onChange={(e) => setPromoStart(e.target.value ? new Date(e.target.value).toISOString() : null)}
                />
                <Button variant="outline" size="sm" onClick={() => setPromoStart(new Date().toISOString())}>
                  Start now
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPromoStart(null)}>
                  Clear
                </Button>
              </div>
              {promoStart && (
                <p className="text-sm text-muted-foreground mt-2">
                  Ends {new Date(new Date(promoStart).getTime() + PROMO_HOURS * 3600000).toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Player login tokens */}
          <Card id="auth" className="scroll-mt-6">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2.5">
                    Player Login Tokens
                    <Badge
                      variant={
                        authMode === "enforce"
                          ? "destructive"
                          : authMode === "soft"
                            ? "default"
                            : "secondary"
                      }
                    >
                      {authMode === "enforce"
                        ? "Required"
                        : authMode === "soft"
                          ? "Checked when sent"
                          : "Off"}
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    Whether the server checks that a request really comes from
                    the player it names (shop, coins, friends, voice, joining
                    rooms). &quot;Required&quot; blocks apps without the token
                    update, so turn it on together with the force update.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                value={authMode}
                onValueChange={(v) => setAuthMode(v as AuthMode)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="off">Off: nothing is checked</SelectItem>
                  <SelectItem value="soft">
                    Checked when sent: old apps still work
                  </SelectItem>
                  <SelectItem value="enforce">
                    Required: requests without a token are refused
                  </SelectItem>
                </SelectContent>
              </Select>

              <div className="rounded-lg border p-3.5">
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <span className="text-sm font-medium">
                    Since the server started
                    {authStats && (
                      <span className="text-muted-foreground font-normal">
                        {" "}
                        ({new Date(authStats.since).toLocaleString()})
                      </span>
                    )}
                  </span>
                  <Button variant="outline" size="sm" onClick={fetchAuthStats}>
                    <RefreshCw size={13} className="mr-1.5" />
                    Refresh
                  </Button>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground text-left">
                      <th className="font-normal py-1"></th>
                      <th className="font-normal py-1">With token</th>
                      <th className="font-normal py-1">Without</th>
                      <th className="font-normal py-1">Refused</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(["http", "sockets"] as const).map((k) => (
                      <tr key={k} className="border-t">
                        <td className="py-1.5">
                          {k === "http" ? "Requests" : "Connections"}
                        </td>
                        <td className="py-1.5 tabular-nums">
                          {authStats?.[k].withToken ?? "–"}
                        </td>
                        <td className="py-1.5 tabular-nums">
                          {authStats?.[k].withoutToken ?? "–"}
                        </td>
                        <td className="py-1.5 tabular-nums">
                          {authStats?.[k].rejected ?? "–"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs text-muted-foreground mt-2">
                  Counted only while the mode is not Off.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Coin Rewards */}
          <Card>
            <CardHeader>
              <CardTitle>Coin Rewards</CardTitle>
              <p className="text-sm text-muted-foreground mt-1.5">
                How many coins players earn from different actions.
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Game Complete
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={gameComplete}
                    onChange={(e) => setGameComplete(Number(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Coins for finishing a game
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Game Win
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={gameWin}
                    onChange={(e) => setGameWin(Number(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Coins for winning a game
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Ad Reward
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={adReward}
                    onChange={(e) => setAdReward(Number(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Coins per ad watched
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Max Ads/Day
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={maxAdsPerDay}
                    onChange={(e) => setMaxAdsPerDay(Number(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Daily ad watch limit
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <label className="text-sm font-medium block">
                  Who pays ad rewards
                </label>
                <Select
                  value={adRewardSource}
                  onValueChange={(v) => setAdRewardSource(v as AdRewardSource)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client">
                      The app says it watched (not verified)
                    </SelectItem>
                    <SelectItem value="ssv">
                      Google&apos;s signed callback only (verified)
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Switch to verified only once the callbacks below match the
                  app&apos;s claims for every ad network. Apps without the
                  update can&apos;t get ad coins after the switch.
                </p>

                <div className="rounded-lg border p-3.5">
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <span className="text-sm font-medium">Last 24 hours</span>
                    <Button variant="outline" size="sm" onClick={fetchAdSsv}>
                      <RefreshCw size={13} className="mr-1.5" />
                      Refresh
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <span className="text-muted-foreground">Unverified claims paid</span>
                    <span className="tabular-nums">{adSsv?.clientClaims ?? "–"}</span>
                    <span className="text-muted-foreground">Verified callbacks</span>
                    <span className="tabular-nums">
                      {adSsv
                        ? Object.values(adSsv.callbacks).reduce((a, b) => a + b, 0)
                        : "–"}
                    </span>
                    {adSsv &&
                      Object.entries(adSsv.callbacks).map(([status, n]) => (
                        <div key={status} className="contents">
                          <span className="text-muted-foreground pl-3">{status}</span>
                          <span className="tabular-nums">{n}</span>
                        </div>
                      ))}
                    <span className="text-muted-foreground">
                      Refused (since server start)
                    </span>
                    <span className="tabular-nums">
                      {adSsv?.rejectedSinceStart ?? "–"}
                    </span>
                  </div>
                  {adSsv && adSsv.networks.length > 0 && (
                    <div className="mt-3 border-t pt-2.5 text-sm">
                      <p className="text-muted-foreground mb-1">By ad network</p>
                      {adSsv.networks.map((n) => (
                        <div key={n.id ?? "none"} className="flex justify-between">
                          <span>
                            {n.id ? (AD_NETWORKS[n.id] ?? n.id) : "unknown"}
                          </span>
                          <span className="tabular-nums">{n.n}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Referrals */}
          <Card id="referral" className="scroll-mt-6">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2.5">
                    Referrals
                    <Badge variant={referralEnabled ? "default" : "secondary"}>
                      {referralEnabled ? "On" : "Off"}
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    A new player who signs up with a friend&apos;s code on a
                    device never used in the game before. Both get coins after
                    the new player finishes their first game.
                  </p>
                </div>
                <Toggle checked={referralEnabled} onChange={setReferralEnabled} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Inviter reward
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={referrerReward}
                    onChange={(e) => setReferrerReward(Number(e.target.value))}
                    disabled={!referralEnabled}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Coins for the player who shared the code
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    New player reward
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={refereeReward}
                    onChange={(e) => setRefereeReward(Number(e.target.value))}
                    disabled={!referralEnabled}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Coins for the player who used the code
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Max referrals per player
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={maxPerReferrer}
                    onChange={(e) => setMaxPerReferrer(Number(e.target.value))}
                    disabled={!referralEnabled}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    0 = no limit
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Weekly leaderboard */}
          <Card id="weekly" className="scroll-mt-6">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2.5">
                    Weekly Leaderboard Rewards
                    <Badge variant={weeklyEnabled ? "default" : "secondary"}>
                      {weeklyEnabled ? "On" : "Off"}
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    Players with the most wins Saturday to Friday (Khartoum
                    time) get coins automatically when the week ends. Ties go
                    to fewer games played, then to whoever got there first.
                  </p>
                </div>
                <Toggle checked={weeklyEnabled} onChange={setWeeklyEnabled} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                {["1st place", "2nd place", "3rd place"].map((label, i) => (
                  <div key={label}>
                    <label className="text-sm font-medium mb-1.5 block">
                      {label}
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={weeklyRewards[i]}
                      onChange={(e) =>
                        setWeeklyRewards((prev) =>
                          prev.map((v, j) => (j === i ? Number(e.target.value) : v)),
                        )
                      }
                      disabled={!weeklyEnabled}
                    />
                    <p className="text-xs text-muted-foreground mt-1">Coins</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Game-forming push */}
          <Card id="room-push" className="scroll-mt-6">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2.5">
                    &quot;Game Starting&quot; Push
                    <Badge variant={roomPush.enabled ? "default" : "secondary"}>
                      {roomPush.enabled ? "On" : "Off"}
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    When a public room reaches the player count below, players
                    who aren&apos;t in a room get a push to join it. Once per
                    room, at most once per cooldown. Players can turn it off in
                    the app&apos;s settings (public rooms notifications).
                  </p>
                </div>
                <Toggle
                  checked={roomPush.enabled}
                  onChange={(enabled) => setRoomPush((p) => ({ ...p, enabled }))}
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {(
                  [
                    ["minPlayers", "Players in room", "Send when this many have joined", 2, 20],
                    ["cooldownMinutes", "Cooldown (minutes)", "Minimum gap between two pushes", 0, 1440],
                    ["fromHour", "From hour", "Khartoum time, 0–24", 0, 24],
                    ["toHour", "To hour", "Khartoum time, 24 = midnight", 0, 24],
                  ] as const
                ).map(([key, label, hint, min, max]) => (
                  <div key={key}>
                    <label className="text-sm font-medium mb-1.5 block">
                      {label}
                    </label>
                    <Input
                      type="number"
                      min={min}
                      max={max}
                      value={roomPush[key]}
                      onChange={(e) =>
                        setRoomPush((p) => ({ ...p, [key]: Number(e.target.value) }))
                      }
                      disabled={!roomPush.enabled}
                    />
                    <p className="text-xs text-muted-foreground mt-1">{hint}</p>
                  </div>
                ))}
                <div className="col-span-2">
                  <label className="text-sm font-medium mb-1.5 block">
                    Who gets it
                  </label>
                  <Select
                    value={roomPush.audience}
                    onValueChange={(v) =>
                      setRoomPush((p) => ({ ...p, audience: v as "all" | "new" }))
                    }
                    disabled={!roomPush.enabled}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All players</SelectItem>
                      <SelectItem value="new">
                        Only players who never finished an online game
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Update Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Update Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Minimum Required Version
                </label>
                <Input
                  placeholder="e.g. 1.1.0"
                  value={minVersion}
                  onChange={(e) => setMinVersion(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Users below this version see the update screen
                </p>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Update Message (Arabic)
                </label>
                <Textarea
                  placeholder="يرجى تحديث التطبيق للاستمرار"
                  value={updateMessage}
                  onChange={(e) => setUpdateMessage(e.target.value)}
                  dir="rtl"
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          {/* Store URLs */}
          <Card>
            <CardHeader>
              <CardTitle>Store Links</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Google Play Store URL
                </label>
                <Input
                  placeholder="https://play.google.com/store/apps/details?id=com.alba3ati.app"
                  value={playStoreUrl}
                  onChange={(e) => setPlayStoreUrl(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Apple App Store URL
                </label>
                <Input
                  placeholder="https://apps.apple.com/app/..."
                  value={appStoreUrl}
                  onChange={(e) => setAppStoreUrl(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Community Links */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2.5">
                    Community Links
                    <Badge variant={communityEnabled ? "default" : "secondary"}>
                      {communityEnabled ? "Visible" : "Hidden"}
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    Show &quot;انضم لمجتمع اللاعبين&quot; on the home screen and
                    landing page footer.
                  </p>
                </div>
                <Toggle
                  checked={communityEnabled}
                  onChange={setCommunityEnabled}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* WhatsApp */}
              <div className="rounded-lg border p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium flex items-center gap-2">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#25D366]">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                    </svg>
                    WhatsApp
                  </span>
                  <Toggle
                    checked={whatsappEnabled}
                    onChange={setWhatsappEnabled}
                  />
                </div>
                <Input
                  placeholder="https://chat.whatsapp.com/..."
                  value={whatsappUrl}
                  onChange={(e) => setWhatsappUrl(e.target.value)}
                />
              </div>

              {/* Facebook */}
              <div className="rounded-lg border p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium flex items-center gap-2">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#1877F2]">
                      <path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />
                    </svg>
                    Facebook
                  </span>
                  <Toggle
                    checked={facebookEnabled}
                    onChange={setFacebookEnabled}
                  />
                </div>
                <Input
                  placeholder="https://www.facebook.com/groups/..."
                  value={facebookUrl}
                  onChange={(e) => setFacebookUrl(e.target.value)}
                />
              </div>

              {/* Telegram */}
              <div className="rounded-lg border p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium flex items-center gap-2">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#0088cc]">
                      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                    </svg>
                    Telegram
                  </span>
                  <Toggle
                    checked={telegramEnabled}
                    onChange={setTelegramEnabled}
                  />
                </div>
                <Input
                  placeholder="https://t.me/..."
                  value={telegramUrl}
                  onChange={(e) => setTelegramUrl(e.target.value)}
                />
              </div>

              {/* Discord */}
              <div className="rounded-lg border p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium flex items-center gap-2">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#5865F2]">
                      <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
                    </svg>
                    Discord
                  </span>
                  <Toggle
                    checked={discordEnabled}
                    onChange={setDiscordEnabled}
                  />
                </div>
                <Input
                  placeholder="https://discord.gg/..."
                  value={discordUrl}
                  onChange={(e) => setDiscordUrl(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Sticky Save Bar */}
          <div className="sticky bottom-4 z-10">
            <div className="flex items-center gap-3 rounded-xl border bg-card/95 backdrop-blur shadow-lg p-3">
              <Button onClick={handleSave} disabled={saving || !settings} size="lg">
                <Save size={15} className="mr-1.5" />
                {saving ? "Saving…" : "Save Settings"}
              </Button>
              {saved && (
                <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                  <CheckCircle2 size={15} />
                  Settings saved
                </span>
              )}
              {saveError && (
                <span className="text-sm text-destructive font-medium flex items-center gap-1.5">
                  <AlertCircle size={15} />
                  {saveError}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
