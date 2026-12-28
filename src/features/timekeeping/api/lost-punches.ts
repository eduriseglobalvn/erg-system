import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";
import { newIdempotencyKey, timekeepingApi } from "./timekeeping-api";
import type { PunchDirection } from "./timekeeping-types";

/**
 * Taps of «Chấm vào» / «Chấm ra» the server has not answered, kept on the device per account so they outlive a reload.
 * They are never sent as punches: once online they go to Phòng đào tạo as evidence for an explanation or a correction.
 */
export type LostTap = { direction: PunchDirection; key: string; reason: string; tappedAt: string };

const KEEP_MS = 30 * 24 * 60 * 60 * 1000; // the server refuses anything older than 31 days
const storageKey = (accountId: string) => `erg:lost-punches:${accountId}`;

export function readLostTaps(accountId = getCurrentAccountId()): LostTap[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey(accountId)) ?? "[]");
    return Array.isArray(parsed) ? (parsed as LostTap[]).filter((tap) => Date.now() - Date.parse(tap.tappedAt) < KEEP_MS) : [];
  } catch {
    return []; // storage blocked (private mode) or damaged
  }
}

/** False when the device refuses to store. */
function write(accountId: string, taps: readonly LostTap[]): boolean {
  try {
    if (taps.length) window.localStorage.setItem(storageKey(accountId), JSON.stringify(taps));
    else window.localStorage.removeItem(storageKey(accountId));
    return true;
  } catch {
    return false;
  }
}

/** Keeps the time of the first tap when the same punch is tried again. */
export function rememberTap(direction: PunchDirection, key = newIdempotencyKey(), reason = "Mất kết nối khi chấm công"): boolean {
  const accountId = getCurrentAccountId();
  const taps = readLostTaps(accountId);
  return taps.some((tap) => tap.key === key) || write(accountId, [...taps, { direction, key, reason, tappedAt: new Date().toISOString() }]);
}

export function forgetTap(key: string, accountId = getCurrentAccountId()): void {
  write(accountId, readLostTaps(accountId).filter((tap) => tap.key !== key));
}

let sending: Promise<void> | null = null;

/** Hands the kept taps over. One the server refuses for good is dropped; anything else stays for the next time. */
export function sendLostTaps(): Promise<void> {
  sending ??= send().finally(() => { sending = null; });
  return sending;
}

async function send() {
  const accountId = getCurrentAccountId();
  if (!navigator.onLine) return;
  for (const { key, ...tap } of readLostTaps(accountId)) {
    try {
      await timekeepingApi.punchAttempt(tap, key);
      forgetTap(key, accountId);
    } catch (error) {
      if ((error as { status?: unknown }).status !== 400) return;
      forgetTap(key, accountId);
    }
  }
}
