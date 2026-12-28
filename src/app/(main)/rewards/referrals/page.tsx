"use client";

import { Gift, Hourglass } from "lucide-react";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { CardRow, type Column } from "@/components/List";
import PlayerLink, { type UserRef } from "@/components/PlayerLink";
import SettingsForm, { NumberField, SwitchRow } from "@/components/SettingsForm";
import StatsCard from "@/components/StatsCard";
import Status from "@/components/Status";
import Time from "@/components/Time";
import { num } from "@/lib/format";
import { saveSettings, useSettings } from "@/lib/settings";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";

interface Referral {
  _id: string;
  name: string;
  createdAt: string;
  referralStatus: "pending" | "rewarded";
  referralRewardedAt: string | null;
  referredBy: (NonNullable<UserRef> & { referralCode?: string }) | null;
}

const State = ({ r }: { r: Referral }) =>
  r.referralStatus === "rewarded" ? <Status tone="green">Paid</Status> : <Status tone="amber">First game pending</Status>;

const columns: Column<Referral>[] = [
  { key: "name", label: "New player", render: (r) => <bdi className="font-medium">{r.name}</bdi> },
  { key: "by", label: "Invited by", render: (r) => <PlayerLink user={r.referredBy} /> },
  { key: "code", label: "Code", render: (r) => r.referredBy?.referralCode ?? "–" },
  { key: "status", label: "Status", render: (r) => <State r={r} /> },
  { key: "joined", label: "Joined", render: (r) => <Time value={r.createdAt} /> },
  { key: "paid", label: "Paid", render: (r) => (r.referralRewardedAt ? <Time value={r.referralRewardedAt} /> : "–") },
];

export default function ReferralsPage() {
  const { params, set, reset, activeCount } = useListParams({ page: "1", search: "", status: "all" });
  const list = useList<Referral>("/admin/referrals", "referrals", toQuery(params));
  const summary = (list.raw as { summary: { pending: number; rewarded: number } } | undefined)?.summary;
  const { data: settings, error: noSettings } = useSettings();
  const rf = settings?.referral;

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:max-w-xl">
        <StatsCard label="Paid invites" value={num(summary?.rewarded)} icon={<Gift />} tone="emerald" loading={!summary} />
        <StatsCard label="First game pending" value={num(summary?.pending)} icon={<Hourglass />} tone="amber" loading={!summary} />
      </div>

      <SettingsForm
        id="referral"
        title="Rewards"
        summary={rf ? (rf.enabled ? `${num(rf.referrerReward)} and ${num(rf.refereeReward)} coins` : "Off") : noSettings ? "Could not load" : "…"}
        description="For a new player who signs up with a friend's code on a new phone. Both are paid after the new player's first finished game."
        values={rf && { enabled: rf.enabled, referrerReward: rf.referrerReward, refereeReward: rf.refereeReward, maxPerReferrer: rf.maxPerReferrer }}
        onSave={(referral) => saveSettings({ referral })}
      >
        {(v, set) => (
          <>
            <SwitchRow label="Pay for invites" checked={v.enabled} onChange={(enabled) => set({ enabled })} />
            <div className="grid grid-cols-2 gap-4">
              <NumberField label="Inviter" hint="Coins" value={v.referrerReward} onChange={(referrerReward) => set({ referrerReward })} />
              <NumberField label="New player" hint="Coins" value={v.refereeReward} onChange={(refereeReward) => set({ refereeReward })} />
              <NumberField label="Limit per inviter" hint="0 means no limit" value={v.maxPerReferrer} onChange={(maxPerReferrer) => set({ maxPerReferrer })} />
            </div>
          </>
        )}
      </SettingsForm>

      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Player, inviter or code" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Status"
          value={params.status}
          onChange={(status) => set({ status })}
          options={[
            { value: "all", label: "All" },
            { value: "rewarded", label: "Paid" },
            { value: "pending", label: "First game pending" },
          ]}
        />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        href={(r) => `/players/${r._id}`}
        card={(r) => (
          <CardRow
            title={<bdi>{r.name}</bdi>}
            badge={<State r={r} />}
            detail={
              <>
                Invited by <PlayerLink user={r.referredBy} />
              </>
            }
            side={<Time value={r.createdAt} />}
          />
        )}
        noun={["invite", "invites"]}
        empty={activeCount ? "No invites match these filters" : "No invites yet"}
        onPage={(p) => set({ page: String(p) })}
        activeCount={activeCount}
        onClear={reset}
      />
    </>
  );
}
