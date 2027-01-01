"use client";

import Link from "next/link";
import { Bot, Bug, ChevronRight, Flag, Headphones, Mail, ShieldAlert } from "lucide-react";
import Panel from "@/components/Panel";
import { PresenceDot, presenceText, type Presence } from "@/components/Presence";
import Status from "@/components/Status";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { useAttention } from "@/lib/attention";
import { useCached } from "@/lib/cache";
import { count, num } from "@/lib/format";
import { modeName } from "@/lib/games";
import { phaseOf, useLiveRooms } from "@/lib/liveRooms";
import { cn } from "@/lib/utils";

interface Stats {
  totalPlayers: number;
  totalGames: number;
  onlinePlayers: number;
  playersInGames: number;
}

interface Day {
  date: string;
  newUsers: number;
  gamesPlayed: number;
  activeUsers: number;
  appUsers: number;
}

type OnlinePlayer = Presence & { _id: string; name: string };

const get = async <T,>(path: string) => (await api.get(path)).data.data as T;
const SHOWN = 5;

function Attention() {
  const { data, error } = useAttention();
  const items = [
    { href: "/inbox/reports", icon: Flag, label: "Pending reports", n: data?.reports },
    { href: "/inbox/messages?status=new", icon: Mail, label: "New messages", n: data?.messages },
    { href: "/inbox/suspicious#frozen", icon: Bot, label: "Frozen accounts to review", n: data?.frozen },
    { href: "/inbox/suspicious", icon: ShieldAlert, label: "Suspicious groups to review", n: data?.suspicious },
    { href: "/errors?status=new", icon: Bug, label: "New app errors", n: data?.newErrors },
  ];
  return (
    <Panel title="Needs attention" flush>
      <ul className="divide-y">
        {items.map(({ href, icon: Icon, label, n }) => (
          <li key={href}>
            <Link href={href} className="flex h-12 items-center gap-3 px-4 text-sm hover:bg-accent/60 active:bg-accent">
              <Icon size={18} className={n ? "text-red-600 dark:text-red-400" : "text-muted-foreground"} />
              <span className={cn("flex-1", !n && "text-muted-foreground")}>{label}</span>
              <span className={cn("tabular-nums", n ? "font-semibold" : "text-muted-foreground")}>{n ?? (error ? "–" : "")}</span>
              <ChevronRight size={16} className="text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function LiveRooms() {
  const { data, error } = useLiveRooms(15000);
  const rooms = data?.rooms ?? [];
  return (
    <Panel title={`Live rooms${data ? ` (${rooms.length})` : ""}`} action={<More href="/games/live" />} flush>
      <ul className="divide-y">
        {rooms.slice(0, SHOWN).map((r) => {
          const phase = phaseOf(r);
          return (
            <li key={r.roomId}>
              <Link href={`/games/live?room=${r.roomId}`} className="flex h-12 items-center gap-2 px-4 text-sm hover:bg-accent/60 active:bg-accent">
                <span className="font-mono font-medium">{r.roomId}</span>
                <Status tone={phase.tone}>{phase.label}</Status>
                {r.mode && <bdi className="text-xs text-muted-foreground">{modeName(r.mode)}</bdi>}
                <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                  {count(r.playerCount || r.numParticipants, "player")}
                  {r.voiceLive && <Headphones size={14} aria-label="Voice on" />}
                </span>
              </Link>
            </li>
          );
        })}
        {rooms.length === 0 && <Empty text={data ? "No live rooms now" : error ? "Could not load live rooms" : ""} />}
      </ul>
    </Panel>
  );
}

function Today() {
  const { data: days } = useCached("home:days", () => get<{ daily: Day[]; timezone: string }>("/admin/daily-stats?days=2"), { every: 60000 });
  const { data: stats } = useCached("home:stats", () => get<Stats>("/admin/stats"), { every: 30000 });
  const day = (offset: number) =>
    days?.daily.find(
      (d) => d.date === new Date(Date.now() - offset * 86400000).toLocaleDateString("en-CA", { timeZone: days.timezone }),
    );
  const [today, yesterday] = [day(0), day(1)];
  const rows: [string, keyof Omit<Day, "date">][] = [
    ["Opened the app", "appUsers"],
    ["Played a game", "activeUsers"],
    ["New players", "newUsers"],
    ["Games finished", "gamesPlayed"],
  ];
  return (
    <Panel title="Today" action={<More href="/analytics/growth" label="Analytics" />}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4">
        {rows.map(([label, key]) => (
          <div key={key}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 h-8 text-2xl font-semibold tabular-nums">{days ? num(today?.[key]) : <Skeleton className="h-7 w-14" />}</dd>
            <dd className="h-4 text-xs text-muted-foreground tabular-nums">{days && `${num(yesterday?.[key])} yesterday`}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 min-h-[29px] border-t pt-3 text-xs text-muted-foreground tabular-nums">
        {stats && `${count(stats.totalPlayers, "player")} and ${count(stats.totalGames, "game")} in total`}
      </p>
    </Panel>
  );
}

function Online() {
  const { data, error } = useCached("home:online", () => get<{ players: OnlinePlayer[] }>("/admin/online-players"), { every: 15000 });
  const players = data?.players ?? [];
  return (
    <Panel title={`Online now${data ? ` (${players.length})` : ""}`} action={<More href="/players?online=yes" />} flush>
      <ul className="divide-y">
        {players.slice(0, SHOWN).map((p) => (
          <li key={p._id}>
            <Link href={`/players/${p._id}`} className="flex h-12 items-center gap-3 px-4 text-sm hover:bg-accent/60 active:bg-accent">
              <PresenceDot presence={p} />
              <bdi className="min-w-0 flex-1 truncate font-medium">{p.name}</bdi>
              <span className="text-xs text-muted-foreground">
                {presenceText(p)}
                {p.roomId && <span className="font-mono"> {p.roomId}</span>}
              </span>
            </Link>
          </li>
        ))}
        {players.length === 0 && <Empty text={data ? "Nobody is online" : error ? "Could not load online players" : ""} />}
      </ul>
    </Panel>
  );
}

const More = ({ href, label = "All" }: { href: string; label?: string }) => (
  <Link href={href} className="flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
    {label}
    <ChevronRight size={16} />
  </Link>
);

const Empty = ({ text }: { text: string }) => <li className="flex h-12 items-center px-4 text-sm text-muted-foreground">{text}</li>;

export default function HomePage() {
  return (
    <>
      <Attention />
      <Today />
      <LiveRooms />
      <Online />
    </>
  );
}
