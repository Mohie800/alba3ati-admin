"use client";

import Field from "@/components/Field";
import SettingsForm, { SwitchRow } from "@/components/SettingsForm";
import SettingsPage from "@/components/SettingsPage";
import { Input } from "@/components/ui/input";
import { PLATFORMS, isUrl, saveSettings, type AppSettings, type Platform } from "@/lib/settings";

const NAMES: Record<Platform, string> = { whatsapp: "WhatsApp", facebook: "Facebook", telegram: "Telegram", discord: "Discord" };

type Community = { shown: boolean } & Record<`${Platform}Url`, string> & Record<`${Platform}On`, boolean>;

const flat = (c: AppSettings["communityLinks"]) =>
  Object.assign(
    { shown: !!c?.enabled },
    ...PLATFORMS.map((p) => ({ [`${p}Url`]: c?.[p]?.url ?? "", [`${p}On`]: !!c?.[p]?.enabled })),
  ) as Community;

const saveCommunity = (changed: Partial<Community>) => {
  const communityLinks: Record<string, unknown> = {};
  if (changed.shown !== undefined) communityLinks.enabled = changed.shown;
  for (const p of PLATFORMS) {
    const url = changed[`${p}Url`];
    const enabled = changed[`${p}On`];
    if (url !== undefined || enabled !== undefined) communityLinks[p] = { url, enabled };
  }
  return saveSettings({ communityLinks });
};

const UrlInput = (props: { value: string; onChange: (v: string) => void; label?: string }) => (
  <Input
    type="url"
    inputMode="url"
    autoCapitalize="none"
    placeholder="https://"
    aria-label={props.label}
    value={props.value}
    onChange={(e) => props.onChange(e.target.value.trim())}
  />
);

export default function LinksPage() {
  return (
    <SettingsPage>
      {(s) => (
        <>
          <SettingsForm
            id="store-links"
            title="Store links"
            description="The update screen opens these."
            values={{ playStoreUrl: s.playStoreUrl, appStoreUrl: s.appStoreUrl }}
            onSave={saveSettings}
            check={(v) => [v.playStoreUrl, v.appStoreUrl].some((u) => u && !isUrl(u)) && "Links must start with https://"}
          >
            {(v, set) => (
              <>
                <Field label="Google Play">
                  <UrlInput value={v.playStoreUrl} onChange={(playStoreUrl) => set({ playStoreUrl })} />
                </Field>
                <Field label="App Store">
                  <UrlInput value={v.appStoreUrl} onChange={(appStoreUrl) => set({ appStoreUrl })} />
                </Field>
              </>
            )}
          </SettingsForm>

          <SettingsForm
            id="community"
            title="Community links"
            values={flat(s.communityLinks)}
            onSave={saveCommunity}
            check={(v) =>
              (PLATFORMS.some((p) => v[`${p}Url`] && !isUrl(v[`${p}Url`])) && "Links must start with https://") ||
              (PLATFORMS.some((p) => v[`${p}On`] && !v[`${p}Url`]) && "Add a link or switch it off")
            }
          >
            {(v, set) => (
              <>
                <SwitchRow
                  label="Show “انضم لمجتمع اللاعبين”"
                  hint="On the app's home screen and at the bottom of the website"
                  checked={v.shown}
                  onChange={(shown) => set({ shown })}
                />
                {PLATFORMS.map((p) => (
                  <div key={p} className="space-y-1 border-t pt-3">
                    <SwitchRow label={NAMES[p]} checked={v[`${p}On`]} onChange={(on) => set({ [`${p}On`]: on } as Partial<Community>)} />
                    <UrlInput label={`${NAMES[p]} link`} value={v[`${p}Url`]} onChange={(url) => set({ [`${p}Url`]: url } as Partial<Community>)} />
                  </div>
                ))}
              </>
            )}
          </SettingsForm>
        </>
      )}
    </SettingsPage>
  );
}
