"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { RemoteTrack, Room } from "livekit-client";
import api from "@/lib/api";
import { monitorChat, type ChatMessage } from "@/lib/chatSocket";
import { toast } from "@/components/Toaster";

const MONITOR_PREFIX = "admin-monitor-";
const MAX_MESSAGES = 200;

export interface LiveParticipant {
  identity: string;
  name: string;
  speaking: boolean;
  micOn: boolean;
}

interface Voice {
  roomId: string | null;
  connecting: string | null;
  live: LiveParticipant[];
  messages: ChatMessage[];
  audioBlocked: boolean;
  listen: (roomId: string) => void;
  stop: () => void;
  enableAudio: () => void;
}

const VoiceContext = createContext<Voice | null>(null);

export function useVoice() {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoice must be used inside <VoiceProvider>");
  return ctx;
}

/** Holds the listen session, so audio keeps playing while other pages are open */
export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [live, setLive] = useState<LiveParticipant[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const roomRef = useRef<Room | null>(null);
  const audioRef = useRef<HTMLDivElement | null>(null);
  const attempt = useRef(0);

  const sync = useCallback(() => {
    const room = roomRef.current;
    setLive(
      room
        ? Array.from(room.remoteParticipants.values())
            .filter((p) => !p.identity.startsWith(MONITOR_PREFIX))
            .map((p) => ({
              identity: p.identity,
              name: p.name || p.identity,
              speaking: p.isSpeaking,
              micOn: p.isMicrophoneEnabled,
            }))
        : [],
    );
  }, []);

  const teardown = useCallback(() => {
    attempt.current++;
    const room = roomRef.current;
    roomRef.current = null;
    room?.disconnect().catch(() => {});
    audioRef.current?.replaceChildren();
  }, []);

  const stop = useCallback(() => {
    teardown();
    setRoomId(null);
    setConnecting(null);
    setLive([]);
    setMessages([]);
    setAudioBlocked(false);
  }, [teardown]);

  const listen = useCallback(
    async (id: string) => {
      stop();
      const mine = attempt.current;
      setConnecting(id);
      try {
        const [{ Room: LiveRoom, RoomEvent, Track }, { data }] = await Promise.all([
          import("livekit-client"),
          api.get("/admin/voice/token", { params: { roomId: id } }),
        ]);
        if (attempt.current !== mine) return;
        const room = new LiveRoom();
        roomRef.current = room;
        room
          .on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
            if (track.kind === Track.Kind.Audio) audioRef.current?.appendChild(track.attach());
            sync();
          })
          .on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
            track.detach().forEach((el) => el.remove());
            sync();
          })
          .on(RoomEvent.ActiveSpeakersChanged, sync)
          .on(RoomEvent.ParticipantConnected, sync)
          .on(RoomEvent.ParticipantDisconnected, sync)
          .on(RoomEvent.TrackMuted, sync)
          .on(RoomEvent.TrackUnmuted, sync)
          .on(RoomEvent.AudioPlaybackStatusChanged, () => setAudioBlocked(!room.canPlaybackAudio))
          .on(RoomEvent.Disconnected, () => {
            if (roomRef.current !== room) return;
            stop();
            toast({ message: `Room ${id} closed`, variant: "info" });
          });
        await room.connect(data.data.url, data.data.token);
        if (attempt.current !== mine) return;
        await room.startAudio().catch(() => {});
        setAudioBlocked(!room.canPlaybackAudio);
        setRoomId(id);
        setConnecting(null);
        sync();
      } catch (err) {
        if (attempt.current !== mine) return;
        stop();
        toast({ message: (err as { userMessage?: string })?.userMessage || "Could not connect to the room's audio" });
      }
    },
    [stop, sync],
  );

  const enableAudio = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    await room.startAudio().catch(() => {});
    setAudioBlocked(!room.canPlaybackAudio);
  }, []);

  useEffect(() => teardown, [teardown]);

  // Joining as a spectator is read-only and invisible to players
  useEffect(() => {
    if (!roomId) return;
    return monitorChat(roomId, (msg) => setMessages((prev) => [...prev, msg].slice(-MAX_MESSAGES)));
  }, [roomId]);

  return (
    <VoiceContext.Provider value={{ roomId, connecting, live, messages, audioBlocked, listen, stop, enableAudio }}>
      {children}
      <div ref={audioRef} className="hidden" aria-hidden />
    </VoiceContext.Provider>
  );
}
