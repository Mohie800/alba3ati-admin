"use client";

import DateFilter from "@/components/DateFilter";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { CardRow, type Column } from "@/components/List";
import Status from "@/components/Status";
import Time from "@/components/Time";
import { REASONS, REPORT_STATUS } from "@/lib/reports";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";

interface Report {
  _id: string;
  reporterName: string;
  reportedPlayerName: string;
  reason: string;
  status: string;
  timesReported: number;
  createdAt: string;
}

const StatusOf = ({ r }: { r: Report }) => {
  const s = REPORT_STATUS[r.status] ?? { label: r.status, tone: "grey" as const };
  return <Status tone={s.tone}>{s.label}</Status>;
};

const Times = ({ n }: { n: number }) =>
  n > 1 ? <span className={n >= 3 ? "font-semibold text-red-600 dark:text-red-400" : ""}>reported {n} times</span> : <>first report</>;

const columns: Column<Report>[] = [
  { key: "player", label: "Reported player", render: (r) => <bdi className="font-medium">{r.reportedPlayerName}</bdi> },
  { key: "times", label: "History", render: (r) => <Times n={r.timesReported} /> },
  { key: "reason", label: "Reason", render: (r) => REASONS[r.reason] ?? r.reason },
  { key: "reporter", label: "Reporter", render: (r) => <bdi>{r.reporterName}</bdi> },
  { key: "status", label: "Status", render: (r) => <StatusOf r={r} /> },
  { key: "date", label: "Date", render: (r) => <Time value={r.createdAt} /> },
];

export default function ReportsPage() {
  const { params, set, reset, activeCount } = useListParams({
    page: "1",
    search: "",
    status: "pending",
    reason: "all",
    from: "",
    to: "",
  });
  const list = useList<Report>("/admin/reports", "reports", toQuery(params), { every: 60000 });

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Name, room or details" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Status"
          value={params.status}
          onChange={(status) => set({ status })}
          options={[
            { value: "pending", label: "Pending" },
            { value: "all", label: "All" },
            { value: "dismissed", label: "Dismissed" },
            { value: "warned", label: "Warned" },
            { value: "banned", label: "Banned" },
          ]}
        />
        <FilterSelect
          label="Reason"
          value={params.reason}
          onChange={(reason) => set({ reason })}
          options={[{ value: "all", label: "All" }, ...Object.entries(REASONS).map(([value, label]) => ({ value, label }))]}
        />
        <DateFilter params={params} set={set} />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        href={(r) => `/inbox/reports/${r._id}`}
        card={(r) => (
          <CardRow
            title={<bdi>{r.reportedPlayerName}</bdi>}
            badge={<StatusOf r={r} />}
            detail={
              <>
                {REASONS[r.reason] ?? r.reason} · <Times n={r.timesReported} />
              </>
            }
            side={<Time value={r.createdAt} />}
          />
        )}
        noun={["report", "reports"]}
        empty={params.status === "pending" && activeCount === 0 ? "No pending reports" : "No reports match these filters"}
        onPage={(p) => set({ page: String(p) })}
        activeCount={activeCount}
        onClear={reset}
      />
    </>
  );
}
