import Link from "next/link";
import { fmtAgo, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface Presence {
  status: "online" | "playing" | "offline";
  roomId?: string | null;
  roomStatus?: string | null;
  lastSeenAt?: string | null;
  lastOpenedDay?: string | null;
}

type State = "game" | "lobby" | "online" | "offline";
const COLORS: Record<State, string> = {
  game: "bg-indigo-500",
  lobby: "bg-amber-500",
  online: "bg-emerald-500",
  offline: "bg-muted-foreground/40",
};

export function presenceState(p?: Presence | null): State {
  if (!p || p.status === "offline") return "offline";
  if (p.status === "playing") return p.roomStatus === "waiting" ? "lobby" : "game";
  return "online";
}

export function presenceText(p?: Presence | null) {
  const state = presenceState(p);
  if (state === "game") return "In game";
  if (state === "lobby") return "In lobby";
  if (state === "online") return "Online";
  if (p?.lastSeenAt) return `Last seen ${fmtAgo(p.lastSeenAt)}`;
  if (p?.lastOpenedDay) return `Last opened ${fmtDate(p.lastOpenedDay)}`;
  return "Last seen not known";
}

export function PresenceDot({ presence, className }: { presence?: Presence | null; className?: string }) {
  return (
    <span
      role="img"
      aria-label={presenceText(presence)}
      className={cn("inline-block size-2.5 shrink-0 rounded-full", COLORS[presenceState(presence)], className)}
    />
  );
}

/** One line of fixed height in every state */
export function PresenceLine({ presence }: { presence?: Presence | null }) {
  const room = presence?.status === "playing" ? presence.roomId : null;
  const line = (
    <>
      <PresenceDot presence={presence} />
      <span className="truncate">
        {presence ? presenceText(presence) : " "}
        {room && (
          <>
            {" · room "}
            <span className="font-mono">{room}</span>
          </>
        )}
      </span>
    </>
  );
  const cls = "flex h-6 min-w-0 items-center gap-2 text-sm";
  return room ? (
    <Link href={`/games/live?room=${room}`} className={cn(cls, "relative underline-offset-4 before:absolute before:-inset-y-2.5 before:inset-x-0 hover:underline")}>
      {line}
    </Link>
  ) : (
    <p className={cn(cls, "text-muted-foreground")}>{line}</p>
  );
}
