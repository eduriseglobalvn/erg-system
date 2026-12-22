import { Store } from "@tanstack/store";
import { useSyncExternalStore } from "react";

export type Presence = { online: boolean; lastSeenAt?: string };
/** `lastSeenAt` is null for people who were never seen or who hide their presence. */
export type PresenceFrame = { userId: string; online: boolean; lastSeenAt?: string | null };

export const presenceStore = new Store<{ online: Record<string, Presence> }>({ online: {} });

const OFFLINE: Presence = { online: false };
const toPresence = (online: boolean, lastSeenAt?: string | null): Presence => (lastSeenAt ? { online, lastSeenAt } : { online });

/** A snapshot lists only who is online (no `online` field), so it replaces everything known before. */
export function applySnapshot(online: { userId: string; lastSeenAt?: string | null }[]) {
  const next = Object.fromEntries(online.map((p) => [p.userId, toPresence(true, p.lastSeenAt)]));
  presenceStore.setState(() => ({ online: next }));
}

export function applyPresence({ userId, online, lastSeenAt }: PresenceFrame) {
  presenceStore.setState((prev) => ({ online: { ...prev.online, [userId]: toPresence(online, lastSeenAt) } }));
}

export const resetPresence = () => presenceStore.setState(() => ({ online: {} }));

function subscribe(notify: () => void) {
  const subscription = presenceStore.subscribe(notify);
  return () => subscription.unsubscribe();
}

export function useOnlinePresence(): Record<string, Presence> {
  const read = () => presenceStore.get().online;
  return useSyncExternalStore(subscribe, read, read);
}

export function usePresence(userId: string): Presence {
  const read = () => presenceStore.get().online[userId] ?? OFFLINE;
  return useSyncExternalStore(subscribe, read, read);
}
