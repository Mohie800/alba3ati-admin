"use client";

import type { Tone } from "@/components/Status";
import api from "@/lib/api";
import { useCached } from "@/lib/cache";
import { PHASES } from "@/lib/games";

export interface LiveRoom {
  roomId: string;
  numParticipants: number;
  /** false: nobody can talk in this phase */
  voiceLive?: boolean;
  mode?: "classic" | "hella" | null;
  status: string | null;
  gamePhase: string | null;
  host: string | null;
  playerCount: number;
  participants: { identity: string; name: string; micOn: boolean }[];
  players: { userId: string | null; name: string; roleId: string | null; status: string; kills: number }[];
}

export const useLiveRooms = (every = 5000) =>
  useCached(
    "live-rooms",
    async () => {
      const { data } = await api.get("/admin/voice/rooms");
      return data.data as { rooms: LiveRoom[]; voiceAvailable?: boolean };
    },
    { every },
  );

export const phaseOf = (r: LiveRoom): { label: string; tone: Tone } =>
  r.status === "waiting" || r.gamePhase === "lobby"
    ? { label: "Lobby", tone: "amber" }
    : { label: PHASES[r.gamePhase ?? ""] ?? r.gamePhase ?? "Playing", tone: "indigo" };
