import { useEffect, useSyncExternalStore } from "react";
import { apiAssetUrl } from "@/lib/platform";
import { fetchMyAvatarUrl } from "@/platform/auth/api/account-security-api";

type AvatarPortal = "lms" | "lcms" | "elearning";

// undefined = not loaded yet, "" = no avatar.
// shortcut: one value per page load, not per account; safe because sign-in is a full-page redirect, key it by account id if login ever becomes in-app.
let current: string | undefined;
let loading = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Called after an upload or removal so every avatar on screen changes at once. */
export function setMyAvatarUrl(url: string) {
  current = url;
  listeners.forEach((listener) => listener());
}

/** The signed-in user's avatar as an <img> src, undefined when none (callers show initials). Loaded once per page load. */
export function useMyAvatarUrl(portal?: AvatarPortal, enabled = true) {
  useEffect(() => {
    if (!enabled || current !== undefined || loading) return;
    loading = true;
    // A failed read counts as "no avatar" so a 3G phone does not retry on every screen.
    void fetchMyAvatarUrl(portal).then(setMyAvatarUrl, () => setMyAvatarUrl("")).finally(() => { loading = false; });
  }, [enabled, portal]);
  const url = useSyncExternalStore(subscribe, () => current);
  return enabled ? apiAssetUrl(url) : undefined;
}
