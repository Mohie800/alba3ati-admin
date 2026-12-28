"use client";

import ErrorState from "@/components/ErrorState";
import { LoadingSettings } from "@/components/SettingsForm";
import { BLANK_SETTINGS, useSettings, type AppSettings } from "@/lib/settings";

/** Shows no form at all when the settings can't be loaded, so defaults are never saved over the real ones */
export default function SettingsPage({ children }: { children: (s: AppSettings) => React.ReactNode }) {
  const { data, error, refresh } = useSettings();
  if (error && !data) return <ErrorState title="Could not load the settings" onRetry={refresh} />;
  return (
    <LoadingSettings value={!data}>
      <div className="max-w-2xl">{children(data ?? BLANK_SETTINGS)}</div>
    </LoadingSettings>
  );
}
