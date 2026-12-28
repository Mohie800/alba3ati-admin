"use client";

import Panel from "@/components/Panel";
import SettingsForm, { NumberField } from "@/components/SettingsForm";
import SettingsPage from "@/components/SettingsPage";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { num } from "@/lib/format";
import { saveSettings } from "@/lib/settings";

interface AdStats {
  callbacks: Record<string, number>;
  networks: { id: string | null; n: number }[];
  clientClaims: number;
  rejectedSinceStart: number;
}

// AdMob ad source ids (the callback's ad_network); others show as the raw id.
const AD_NETWORKS: Record<string, string> = { "5450213213286189855": "AdMob" };

const Row = ({ label, value, sub }: { label: string; value?: number; sub?: boolean }) => (
  <div className="flex min-h-10 items-center justify-between gap-3 px-4 text-sm">
    <dt className={sub ? "pl-4 break-all text-muted-foreground" : ""}>{label}</dt>
    <dd className="tabular-nums">{value === undefined ? "–" : num(value)}</dd>
  </div>
);

export default function AmountsPage() {
  const { data: ads } = useCached(
    "ad-stats",
    async () => {
      const { data } = await api.get("/admin/ad-ssv-stats");
      return data.data as AdStats;
    },
    { every: 60000 },
  );

  return (
    <SettingsPage>
      {(s) => (
        <>
          <SettingsForm
            id="game-coins"
            title="Games"
            values={{ gameComplete: s.coinRewards.gameComplete, gameWin: s.coinRewards.gameWin }}
            onSave={(coinRewards) => saveSettings({ coinRewards })}
          >
            {(v, set) => (
              <div className="grid grid-cols-2 gap-4">
                <NumberField label="Finishing a game" hint="Coins" value={v.gameComplete} onChange={(gameComplete) => set({ gameComplete })} />
                <NumberField label="Winning a game" hint="Coins" value={v.gameWin} onChange={(gameWin) => set({ gameWin })} />
              </div>
            )}
          </SettingsForm>

          <SettingsForm
            id="ad-coins"
            title="Ads"
            values={{
                adReward: s.coinRewards.adReward,
                maxAdsPerDay: s.coinRewards.maxAdsPerDay,
                adRewardSource: s.coinRewards.adRewardSource ?? "client",
            }}
            onSave={(coinRewards) => saveSettings({ coinRewards })}
            ask={(changed) =>
              changed.adRewardSource === "ssv" && {
                title: "Pay only verified ads?",
                body: "Do this once the callbacks below match the app's claims for every ad network. Apps without the update stop getting ad coins.",
                confirm: "Pay verified only",
                destructive: true,
              }
            }
          >
            {(v, set) => (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <NumberField label="Watching an ad" hint="Coins" value={v.adReward} onChange={(adReward) => set({ adReward })} />
                  <NumberField label="Ads per day" hint="Limit for each player" value={v.maxAdsPerDay} onChange={(maxAdsPerDay) => set({ maxAdsPerDay })} />
                </div>
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Who confirms the ad was watched</p>
                  <Select value={v.adRewardSource} onValueChange={(a) => set({ adRewardSource: a as "client" | "ssv" })}>
                    <SelectTrigger className="w-full" aria-label="Who confirms the ad was watched">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="client">The app (not verified)</SelectItem>
                      <SelectItem value="ssv">Google&apos;s signed callback (verified)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </SettingsForm>

          <Panel title="Ads in the last 24 hours" flush>
            <dl className="divide-y">
              <Row label="Paid on the app's word" value={ads?.clientClaims} />
              <Row label="Verified callbacks" value={ads && Object.values(ads.callbacks).reduce((a, b) => a + b, 0)} />
              {ads && Object.entries(ads.callbacks).map(([k, n]) => <Row key={k} label={k} value={n} sub />)}
              <Row label="Refused since the server started" value={ads?.rejectedSinceStart} />
              {ads?.networks.map((n) => <Row key={n.id ?? "none"} label={n.id ? (AD_NETWORKS[n.id] ?? n.id) : "Unknown network"} value={n.n} sub />)}
            </dl>
          </Panel>
        </>
      )}
    </SettingsPage>
  );
}
