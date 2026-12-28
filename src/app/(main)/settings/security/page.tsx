"use client";

import Panel from "@/components/Panel";
import SettingsForm from "@/components/SettingsForm";
import SettingsPage from "@/components/SettingsPage";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { fmtDateTime, num } from "@/lib/format";
import { saveSettings } from "@/lib/settings";

type Mode = "off" | "soft" | "enforce";
type Counts = { withToken: number; withoutToken: number; rejected: number };

export default function SecurityPage() {
  const { data: stats } = useCached(
    "auth-stats",
    async () => {
      const { data } = await api.get("/admin/auth-stats");
      return data.data as { since: string; http: Counts; sockets: Counts };
    },
    { every: 30000 },
  );
  const cell = (n?: number) => <td className="py-2 text-right tabular-nums">{n === undefined ? "–" : num(n)}</td>;

  return (
    <SettingsPage>
      {(s) => (
        <>
          <SettingsForm
            id="tokens"
            title="Player login tokens"
            description="Checks that a request really comes from the player it names: store, coins, friends, voice and joining rooms."
            values={{ authMode: (s.authMode ?? "off") as Mode }}
            onSave={saveSettings}
            ask={(changed) =>
              changed.authMode === "enforce"
                ? {
                    title: "Refuse apps without a token?",
                    body: "Players on versions without login tokens can't play until they update. Turn on force update with it.",
                    confirm: "Require tokens",
                    destructive: true,
                  }
                : {
                    title: changed.authMode === "off" ? "Stop checking tokens?" : "Check tokens only when sent?",
                    body: "Requests without a token will be accepted.",
                    confirm: "Change",
                  }
            }
          >
            {(v, set) => (
              <Select value={v.authMode} onValueChange={(m) => set({ authMode: m as Mode })}>
                <SelectTrigger className="w-full" aria-label="Login tokens">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="off">Off: nothing is checked</SelectItem>
                  <SelectItem value="soft">Checked when sent: old apps work</SelectItem>
                  <SelectItem value="enforce">Required: no token, no access</SelectItem>
                </SelectContent>
              </Select>
            )}
          </SettingsForm>

          <Panel title="Since the server started">
            <p className="mb-2 h-5 text-[length:var(--text-meta)] text-muted-foreground">{stats && `${fmtDateTime(stats.since)}. Not counted while the check is off.`}</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th />
                  <th className="py-1 text-right font-normal">With token</th>
                  <th className="py-1 text-right font-normal">Without</th>
                  <th className="py-1 text-right font-normal">Refused</th>
                </tr>
              </thead>
              <tbody className="divide-y border-t">
                {(["http", "sockets"] as const).map((k) => (
                  <tr key={k}>
                    <td className="py-2">{k === "http" ? "Requests" : "Connections"}</td>
                    {cell(stats?.[k].withToken)}
                    {cell(stats?.[k].withoutToken)}
                    {cell(stats?.[k].rejected)}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </SettingsPage>
  );
}
