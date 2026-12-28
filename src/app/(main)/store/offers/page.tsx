"use client";

import Field from "@/components/Field";
import SettingsForm, { SwitchRow } from "@/components/SettingsForm";
import SettingsPage from "@/components/SettingsPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { count, fmtDateTime, toLocalInput } from "@/lib/format";
import { saveSettings } from "@/lib/settings";

const STARTER_DAYS = 20;
const PROMO_HOURS = 24;
const HOUR = 3600000;

const time = (iso: string) => new Date(iso).getTime();
const promoEnd = (start: string) => new Date(time(start) + PROMO_HOURS * HOUR).toISOString();

function starterState(endsAt: string | null) {
  if (!endsAt) return "Open with no end";
  const left = time(endsAt) - Date.now();
  return left <= 0 ? `Ended ${fmtDateTime(endsAt)}` : `Ends ${fmtDateTime(endsAt)}, ${count(Math.ceil(left / 24 / HOUR), "day")} left`;
}

function promoState(start: string | null) {
  if (!start) return "Off";
  const now = Date.now();
  const end = promoEnd(start);
  if (now < time(start)) return `Starts ${fmtDateTime(start)}, ends ${fmtDateTime(end)}`;
  return now < time(end) ? `On now, ends ${fmtDateTime(end)}` : `Ended ${fmtDateTime(end)}`;
}

function WhenField({ label, value, onChange, preset }: { label: string; value: string | null; onChange: (iso: string | null) => void; preset: { label: string; at: () => number } }) {
  return (
    <>
      <Field label={label}>
        <Input
          type="datetime-local"
          value={toLocalInput(value)}
          onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)}
        />
      </Field>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => onChange(new Date(preset.at()).toISOString())}>
          {preset.label}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
          Clear
        </Button>
      </div>
    </>
  );
}

export default function OffersPage() {
  return (
    <SettingsPage>
      {(s) => (
        <>
          <SettingsForm
            id="draws"
            title="Draws"
            values={{ enabled: !!s.draws?.enabled, directBuy: s.draws?.directBuy ?? true, giftEnabled: !!s.draws?.giftEnabled }}
            onSave={(draws) => saveSettings({ draws })}
          >
            {(v, set) => (
              <>
                <SwitchRow
                  label="Draws"
                  hint="Packs, the welcome gift and دكان الخرد. When off, the app shows the old shop."
                  checked={v.enabled}
                  onChange={(enabled) => set({ enabled })}
                />
                <SwitchRow
                  label="Buying items directly"
                  hint="Frames, colours and pictures for coins, without a draw. Players keep what they own either way."
                  checked={v.directBuy}
                  onChange={(directBuy) => set({ directBuy })}
                />
                <SwitchRow
                  label="Welcome gift (10 starter cards)"
                  hint="Can be claimed only while the starter pack is open"
                  checked={v.giftEnabled}
                  onChange={(giftEnabled) => set({ giftEnabled })}
                />
              </>
            )}
          </SettingsForm>

          <SettingsForm
            id="starter"
            title="Starter pack (باقة البداية)"
            description="Ends at the same time for every player, then leaves the store."
            values={{ starterEndsAt: s.draws?.starterEndsAt ?? null }}
            onSave={(draws) => saveSettings({ draws })}
          >
            {(v, set) => (
              <>
                <p className="text-sm font-medium">{starterState(v.starterEndsAt)}</p>
                <WhenField
                  label="Ends"
                  value={v.starterEndsAt}
                  onChange={(starterEndsAt) => set({ starterEndsAt })}
                  preset={{ label: `${STARTER_DAYS} days from now`, at: () => Date.now() + STARTER_DAYS * 24 * HOUR }}
                />
              </>
            )}
          </SettingsForm>

          <SettingsForm
            id="goat"
            title="Free goat day (الغنماية)"
            description={`Every player gets the goat in دولابك for ${PROMO_HOURS} hours, then it comes off players who don't own it.`}
            values={{ startsAt: s.petPromo?.startsAt ?? null }}
            onSave={({ startsAt = null }) => saveSettings({ petPromo: { startsAt, endsAt: startsAt && promoEnd(startsAt) } })}
            ask={({ startsAt }) =>
              !!startsAt &&
              time(promoEnd(startsAt)) > Date.now() && {
                title: time(startsAt) <= Date.now() + 60000 ? "Start the goat day now?" : `Start the goat day on ${fmtDateTime(startsAt)}?`,
                body: "Every player gets a push when it starts.",
                confirm: "Start and send",
              }
            }
          >
            {(v, set) => (
              <>
                <p className="text-sm font-medium">{promoState(v.startsAt)}</p>
                <WhenField label="Starts" value={v.startsAt} onChange={(startsAt) => set({ startsAt })} preset={{ label: "Now", at: Date.now }} />
              </>
            )}
          </SettingsForm>
        </>
      )}
    </SettingsPage>
  );
}
