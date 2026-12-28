"use client";

import Field from "@/components/Field";
import SettingsForm, { NumberField, SwitchRow } from "@/components/SettingsForm";
import SettingsPage from "@/components/SettingsPage";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { saveSettings, type AppSettings } from "@/lib/settings";

const inRange = (v: number | "", min: number, max: number) => v !== "" && v >= min && v <= max;

export default function AppSettingsPage() {
  return (
    <SettingsPage>
      {(s) => (
        <>
          <SettingsForm
            id="update"
            title="Force update"
            description="Players on an older version than the minimum see the update screen and can't play until they update."
            values={{ forceUpdate: s.forceUpdate, minVersion: s.minVersion, updateMessage: s.updateMessage }}
            onSave={saveSettings}
            check={(v) => !/^\d+\.\d+\.\d+$/.test(v.minVersion) && "The version must look like 2.2.0"}
            ask={(changed, v) =>
              v.forceUpdate &&
              ("forceUpdate" in changed || "minVersion" in changed) && {
                title: `Force everyone below ${v.minVersion} to update?`,
                body: "They can't play until they update. Check that this version is already out on Google Play and the App Store.",
                confirm: "Force update",
                destructive: true,
              }
            }
          >
            {(v, set) => (
              <>
                <SwitchRow label="Force update" checked={v.forceUpdate} onChange={(forceUpdate) => set({ forceUpdate })} tone="destructive" />
                <Field label="Minimum version" hint={v.forceUpdate ? undefined : "Used only while force update is on"}>
                  <Input value={v.minVersion} onChange={(e) => set({ minVersion: e.target.value.trim() })} placeholder="2.2.0" autoCapitalize="none" />
                </Field>
                <Field label="Message (Arabic)">
                  <Textarea dir="rtl" rows={2} value={v.updateMessage} onChange={(e) => set({ updateMessage: e.target.value })} />
                </Field>
              </>
            )}
          </SettingsForm>

          <SettingsForm
            id="maintenance"
            title="Maintenance"
            description="Stops players from creating and joining rooms. Games already running continue."
            values={{ maintenanceMode: s.maintenanceMode, maintenanceMessage: s.maintenanceMessage }}
            onSave={saveSettings}
            ask={(changed) =>
              changed.maintenanceMode && {
                title: "Turn on maintenance?",
                body: "Nobody can create or join a room until you turn it off.",
                confirm: "Turn on",
                destructive: true,
              }
            }
          >
            {(v, set) => (
              <>
                <SwitchRow label="Maintenance mode" checked={v.maintenanceMode} onChange={(maintenanceMode) => set({ maintenanceMode })} tone="destructive" />
                <Field label="Message (Arabic)">
                  <Textarea dir="rtl" rows={2} value={v.maintenanceMessage} onChange={(e) => set({ maintenanceMessage: e.target.value })} />
                </Field>
              </>
            )}
          </SettingsForm>

          <SettingsForm
            id="room-push"
            title="“Game starting” push"
            description="When a public room fills up, players who aren't in a room get a push to join it. Once per room, and players can turn it off in the app."
            values={s.publicRoomPush && pick(s.publicRoomPush)}
            onSave={(publicRoomPush) => saveSettings({ publicRoomPush })}
            check={(v) =>
              (!inRange(v.minPlayers, 2, 20) && "Players in room must be 2 to 20") ||
              (!inRange(v.cooldownMinutes, 0, 1440) && "The gap must be 0 to 1440 minutes") ||
              ((!inRange(v.fromHour, 0, 24) || !inRange(v.toHour, 0, 24)) && "Hours must be 0 to 24")
            }
          >
            {(v, set) => (
              <>
                <SwitchRow label="Send it" checked={v.enabled} onChange={(enabled) => set({ enabled })} />
                <div className="grid grid-cols-2 gap-4">
                  <NumberField label="Players in room" hint="Sends at this many" value={v.minPlayers} onChange={(minPlayers) => set({ minPlayers })} />
                  <NumberField label="Gap (minutes)" hint="Least time between two" value={v.cooldownMinutes} onChange={(cooldownMinutes) => set({ cooldownMinutes })} />
                  <NumberField label="From hour" hint="Khartoum time" value={v.fromHour} onChange={(fromHour) => set({ fromHour })} />
                  <NumberField label="To hour" hint="24 is midnight" value={v.toHour} onChange={(toHour) => set({ toHour })} />
                </div>
                <Field label="Who gets it">
                  <Select value={v.audience} onValueChange={(a) => set({ audience: a as "all" | "new" })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All players</SelectItem>
                      <SelectItem value="new">Players who never finished an online game</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </>
            )}
          </SettingsForm>
        </>
      )}
    </SettingsPage>
  );
}

const pick = ({ enabled, minPlayers, cooldownMinutes, fromHour, toHour, audience }: NonNullable<AppSettings["publicRoomPush"]>) => ({
  enabled,
  minPlayers,
  cooldownMinutes,
  fromHour,
  toHour,
  audience,
});
