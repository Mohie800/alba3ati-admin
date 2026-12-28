"use client";

import DateFilter from "@/components/DateFilter";
import { FilterBar, FilterSelect } from "@/components/FilterBar";
import List, { CardRow, type Column } from "@/components/List";
import Time from "@/components/Time";
import { useList } from "@/lib/useList";
import { toQuery, useListParams } from "@/lib/useListParams";
import { MessageStatus } from "./shared";

interface Contact {
  _id: string;
  playerName: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  source: "app" | "landing";
  status: string;
  createdAt: string;
}

const from = (c: Contact) => (c.source === "landing" ? "Website" : "App");

const columns: Column<Contact>[] = [
  { key: "name", label: "From", render: (c) => <bdi className="font-medium">{c.playerName}</bdi> },
  {
    key: "message",
    label: "Message",
    render: (c) => <bdi className="block max-w-96 truncate">{c.source === "landing" ? c.message : c.subject}</bdi>,
  },
  { key: "source", label: "Source", render: from },
  { key: "contact", label: "Contact", render: (c) => c.email || c.phone || "–" },
  { key: "status", label: "Status", render: (c) => <MessageStatus status={c.status} /> },
  { key: "date", label: "Date", render: (c) => <Time value={c.createdAt} /> },
];

export default function MessagesPage() {
  const { params, set, reset, activeCount } = useListParams({
    page: "1",
    search: "",
    status: "all",
    source: "all",
    from: "",
    to: "",
  });
  const list = useList<Contact>("/admin/contacts", "contacts", toQuery(params), { every: 60000 });

  return (
    <>
      <FilterBar
        search={{ value: params.search, onChange: (search) => set({ search }), placeholder: "Name, email or message" }}
        activeCount={activeCount}
        onClear={reset}
      >
        <FilterSelect
          label="Status"
          value={params.status}
          onChange={(status) => set({ status })}
          options={[
            { value: "all", label: "All" },
            { value: "new", label: "New" },
            { value: "read", label: "Read" },
            { value: "responded", label: "Answered" },
          ]}
        />
        <FilterSelect
          label="Source"
          value={params.source}
          onChange={(source) => set({ source })}
          options={[
            { value: "all", label: "All" },
            { value: "app", label: "App" },
            { value: "landing", label: "Website" },
          ]}
        />
        <DateFilter params={params} set={set} />
      </FilterBar>
      <List
        list={list}
        columns={columns}
        href={(c) => `/inbox/messages/${c._id}`}
        card={(c) => (
          <CardRow
            title={<bdi>{c.playerName}</bdi>}
            badge={<MessageStatus status={c.status} />}
            detail={<bdi>{c.source === "landing" ? c.message : c.subject}</bdi>}
            side={
              <>
                {from(c)} · <Time value={c.createdAt} />
              </>
            }
          />
        )}
        noun={["message", "messages"]}
        empty={activeCount ? "No messages match these filters" : "No messages yet"}
        onPage={(p) => set({ page: String(p) })}
        activeCount={activeCount}
        onClear={reset}
      />
    </>
  );
}
