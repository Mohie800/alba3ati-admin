"use client";

import { Headphones, Mic, MicOff, Radio, Square, Users } from "lucide-react";
import ErrorState from "@/components/ErrorState";
import PlayerLink from "@/components/PlayerLink";
import Status from "@/components/Status";
import { useVoice } from "@/components/VoiceProvider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { count } from "@/lib/format";
import { modeName } from "@/lib/games";
import { phaseOf, useLiveRooms, type LiveRoom } from "@/lib/liveRooms";
import { roleName } from "@/lib/roles";
import { useListParams } from "@/lib/useListParams";
import { cn } from "@/lib/utils";

function RoomCard({ room, listenable }: { room: LiveRoom; listenable: boolean }) {
  const voice = useVoice();
  const listening = voice.roomId === room.roomId;
  const connecting = voice.connecting === room.roomId;
  const phase = phaseOf(room);
  const mics = new Map(room.participants.map((p) => [p.identity, p.micOn]));
  const speaking = new Set(listening ? voice.live.filter((p) => p.speaking).map((p) => p.identity) : []);
  const alive = room.players.filter((p) => p.status !== "dead").length;
  const people = room.players.length
    ? room.players
    : room.participants.map((p) => ({ userId: p.identity, name: p.name, roleId: null, status: "alive", kills: 0 }));

  return (
    <section className={cn("overflow-hidden rounded-xl border bg-card", listening && "border-indigo-500")}>
      <div className="flex items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono font-semibold">{room.roomId}</h2>
            <Status tone={phase.tone}>{phase.label}</Status>
            {room.mode && <span className="text-xs text-muted-foreground">{modeName(room.mode)}</span>}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {room.status === "playing" ? `${alive} of ${count(room.players.length, "player")} alive` : count(room.playerCount, "player")}
            {" · "}
            {room.numParticipants} in voice
          </p>
        </div>
        <Button
          size="sm"
          variant={listening ? "destructive" : "outline"}
          disabled={connecting || (!listening && (!listenable || !room.voiceLive))}
          onClick={() => (listening ? voice.stop() : voice.listen(room.roomId))}
          className="w-28"
        >
          {listening ? <Square /> : room.voiceLive ? <Headphones /> : <MicOff />}
          {listening ? "Stop" : connecting ? "Joining…" : room.voiceLive ? "Listen" : "No voice"}
        </Button>
      </div>
      <ul className="divide-y border-t text-sm">
        {people.map((p, i) => {
          const dead = p.status === "dead";
          return (
            <li key={p.userId ?? i} className="flex min-h-11 items-center gap-2 px-4 md:min-h-9">
              <span
                aria-hidden
                className={cn("size-2 shrink-0 rounded-full", p.userId && speaking.has(p.userId) ? "bg-emerald-500" : "bg-transparent")}
              />
              <PlayerLink
                user={p.userId ? { _id: p.userId, name: p.name } : null}
                fallback={p.name}
                className={cn("truncate", dead && "text-muted-foreground line-through")}
              />
              {p.userId === room.host && <span className="text-xs text-muted-foreground">host</span>}
              <span className="ml-auto flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                {p.roleId && <bdi>{roleName(p.roleId)}</bdi>}
                {p.userId &&
                  mics.has(p.userId) &&
                  (mics.get(p.userId) ? (
                    <Mic size={14} aria-label="Microphone on" className="text-emerald-500" />
                  ) : (
                    <MicOff size={14} aria-label="Microphone off" />
                  ))}
              </span>
            </li>
          );
        })}
        {people.length === 0 && <li className="px-4 py-3 text-muted-foreground">Nobody in the room</li>}
      </ul>
      {listening && (
        <div className="border-t p-4">
          <h3 className="mb-2 text-sm font-semibold">Chat</h3>
          <ul className="h-48 space-y-1.5 overflow-y-auto text-sm">
            {voice.messages.length === 0 && <li className="text-muted-foreground">Messages appear here from now on.</li>}
            {voice.messages.map((m, i) => (
              <li key={i} className="break-words">
                <bdi className="font-semibold">{m.senderName || m.sender}</bdi>: <bdi>{m.message}</bdi>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function LivePage() {
  const { params, reset } = useListParams({ room: "" });
  const { data, error, refresh } = useLiveRooms();
  const rooms = (data?.rooms ?? []).filter((r) => !params.room || r.roomId === params.room);

  if (error && !data) return <ErrorState title="Could not load live rooms" onRetry={refresh} />;
  return (
    <>
      <div className="mb-1 flex h-11 items-center gap-2 text-sm text-muted-foreground" role="status">
        {!data ? "Loading…" : params.room ? <>Room <span className="font-mono">{params.room}</span></> : count(rooms.length, "live room")}
        {data?.voiceAvailable === false && " · voice server not reachable"}
        {params.room && (
          <button type="button" onClick={reset} className="h-full px-1 font-medium text-foreground underline underline-offset-4">
            Show all rooms
          </button>
        )}
      </div>
      {!data ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      ) : rooms.length === 0 ? (
        <div className="flex h-60 flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 text-center text-sm text-muted-foreground">
          <Radio size={22} />
          {params.room ? "This room is closed" : "No live rooms now"}
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rooms.map((r) => (
            <RoomCard key={r.roomId} room={r} listenable={data.voiceAvailable !== false} />
          ))}
        </div>
      )}
      <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <Users size={14} className="mt-0.5 shrink-0" />
        Players don&apos;t see or hear you while you listen. Use it for moderation only, and keep your terms of service
        saying that rooms may be monitored.
      </p>
    </>
  );
}
