import { Store } from "@tanstack/store";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { ClientMessage, ServerMessage } from "@/features/games/game-types";
import { applyServerMessage, initialRoomViewState, type RoomViewState } from "@/features/games/room-state";
import { realtimeClient, type RealtimeStatus, type TopicSubscription } from "@/lib/realtime/realtime-client";

/**
 * Realtime room state: topic `game:<roomId>` on the shared socket in, TanStack Store out (no Query for the live stream).
 * Every (re)subscribe gets a fresh `room.state` from the server, so no resume message is needed.
 * `onTeam` gets what a player of the same group sent; that never becomes room state.
 * `onFrame` sees every other message as it comes, for a game with messages of its own that move too fast for React state.
 */
export function useGameSocket(roomId: string, onTeam?: (from: string, data: unknown) => void, onFrame?: (type: string, data: unknown) => void) {
  // One store per mounted room; the page remounts (key=roomId) when the room changes.
  const [store] = useState(() => new Store<RoomViewState>(initialRoomViewState));
  const subRef = useRef<TopicSubscription | null>(null);
  const joinRef = useRef<() => void>(() => {});
  const teamRef = useRef(onTeam);
  const frameRef = useRef(onFrame);
  useEffect(() => {
    teamRef.current = onTeam;
    frameRef.current = onFrame;
  });

  useEffect(() => {
    const setConnection = (connection: RealtimeStatus, attempt: number) =>
      store.setState((prev) => ({
        ...prev,
        connection,
        attempt,
        droppedAtMs: connection === "open" ? null : (prev.droppedAtMs ?? (connection === "reconnecting" ? Date.now() : null)),
      }));
    const join = () => {
      subRef.current?.unsubscribe();
      subRef.current = realtimeClient().subscribe(`game:${roomId}`, {
        onFrame: (frame) => {
          const message = frame as ServerMessage;
          if (message.type === "team") teamRef.current?.(message.data.from, message.data.data);
          else {
            frameRef.current?.(message.type, message.data);
            store.setState((prev) => applyServerMessage(prev, message, Date.now()));
          }
        },
        onStatus: setConnection,
        // The same account opened this room on another device: stop here instead of kicking it back.
        onClosed: () => setConnection("failed", 0),
      });
    };
    joinRef.current = join;
    join();
    return () => {
      subRef.current?.unsubscribe();
      subRef.current = null;
      joinRef.current = () => {};
    };
  }, [roomId, store]);

  const state = useSyncExternalStore(
    useCallback((notify) => { const sub = store.subscribe(notify); return () => sub.unsubscribe(); }, [store]),
    () => store.get(),
    () => store.get(),
  );
  const send = useCallback((message: ClientMessage) => subRef.current?.send(message.type, message.data) ?? false, []);
  // "Thử lại ngay": re-join (the server may have closed this subscription) and reconnect now.
  const retryNow = useCallback(() => {
    joinRef.current();
    realtimeClient().retryNow();
  }, []);
  return { state, send, retryNow };
}
