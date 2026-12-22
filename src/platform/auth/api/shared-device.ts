import { STUDENT_LOCAL_SESSION_KEY, TEACHER_LOCAL_SESSION_KEY } from "@/platform/auth/api/auth-token-storage";
import { getPersistedJsonValue, removePersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

/**
 * Shared computer (school computer room): nobody is remembered there.
 * A teacher or admin turns it on once per computer by opening the login page (LMS or student host) with
 * `?shared-device=on` (e.g. https://<host>/login?shared-device=on) and off with `?shared-device=off`.
 * The flag lives in this browser's localStorage, so it is per computer and per browser profile.
 */
export const SHARED_DEVICE_KEY = "erg-shared-device";

export function isSharedDevice() {
  return getPersistedJsonValue<boolean>(SHARED_DEVICE_KEY, false) === true;
}

export function applySharedDeviceParam(search: string) {
  const value = new URLSearchParams(search).get("shared-device");
  if (value === "on") {
    setPersistedJsonValue(SHARED_DEVICE_KEY, true);
    // Whoever was remembered before the switch must not stay signed in on the shared computer.
    removePersistedJsonValue(STUDENT_LOCAL_SESSION_KEY);
    removePersistedJsonValue(TEACHER_LOCAL_SESSION_KEY);
  } else if (value === "off") {
    removePersistedJsonValue(SHARED_DEVICE_KEY);
  }
}
