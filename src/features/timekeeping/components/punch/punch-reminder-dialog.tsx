import { useEffect, useState, useSyncExternalStore } from "react";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { PUNCH_REMINDER_ATTRIBUTE } from "@/features/notifications/push/push-floating-model";
import { useQuizActive } from "@/features/notifications/push/use-html-flags";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { useTimekeepingToday } from "../../api/timekeeping-query";
import { hhmm } from "./punch-format";
import { schoolBlockId } from "./school-punch-state";

/** It runs on every page, so it asks far less often than the punch screens. */
const ASK_EVERY_MS = 5 * 60_000;
const PUNCH_PAGES = /^\/(teacher|ams)\/timekeeping(\/|$)/;
/** «Để sau» lasts for this app open only, per account, day and direction. */
const dismissedThisOpen = new Set<string>();

function subscribeFullscreen(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}
const readFullscreen = () => Boolean(document.fullscreenElement);

type PunchReminderDialogProps = {
  /** May this user punch at all. */
  enabled: boolean;
  pathname: string;
  /** `hash` scrolls the punch screen to the block the reminder is about; "" for the daily punch. */
  onOpen: (hash: string) => void;
};

/** "You have not punched" popup. The server decides when (`today.reminder`); this only decides where it may show. */
export function PunchReminderDialog({ enabled, pathname, onOpen }: PunchReminderDialogProps) {
  // A punch page runs its own, faster `today` timer and never shows this popup.
  const mayShow = enabled && !PUNCH_PAGES.test(pathname);
  const { data: today, isError } = useTimekeepingToday(mayShow, ASK_EVERY_MS);
  const quizActive = useQuizActive();
  const fullscreen = useSyncExternalStore(subscribeFullscreen, readFullscreen);
  const [, setDismissCount] = useState(0);
  // «Chấm ngay» closes it until the page changes; leaving the punch page without punching reminds again.
  const [openedFrom, setOpenedFrom] = useState<string | null>(null);
  if (openedFrom !== null && openedFrom !== pathname) setOpenedFrom(null);

  // One popup at a time; the school's first, its window is the shorter one. The server alone says who is reminded.
  const account = getAuthScope("lms").accountId;
  const keyOf = (what: string) => `${account}:${today?.date}:${what}`;
  const school = today?.schoolPunches?.find((s) => s.reminder && !dismissedThisOpen.has(keyOf(`${s.schoolId}:${s.reminder}`)));
  const reminder = school?.reminder ?? today?.reminder;
  const key = keyOf(school ? `${school.schoolId}:${reminder}` : `${reminder}`);
  const show = mayShow && !isError && Boolean(reminder) && !quizActive && !fullscreen
    && !dismissedThisOpen.has(key) && openedFrom !== pathname;
  useEffect(() => {
    if (!show) return;
    document.documentElement.setAttribute(PUNCH_REMINDER_ATTRIBUTE, "");
    return () => document.documentElement.removeAttribute(PUNCH_REMINDER_ATTRIBUTE);
  }, [show]);
  if (!show || !today) return null;

  const later = () => {
    dismissedThisOpen.add(key);
    setDismissCount((count) => count + 1);
  };
  const shift = today.shift;

  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={later} variant="text">Để sau</ErgButton>
          <ErgButton onClick={() => { setOpenedFrom(pathname); onOpen(school ? `#${schoolBlockId(school.schoolId)}` : ""); }} variant="contained">Chấm ngay</ErgButton>
        </>
      }
      maxWidth="xs"
      onClose={later}
      open
      title={`Bạn chưa chấm ${reminder === "OUT" ? "ra" : "vào"}${school ? " tại trường" : ""}`}
    >
      {school ? <Typography variant="body2">{`${school.schoolName ?? ""} · tiết ${hhmm(school.periodStart)}–${hhmm(school.periodEnd)}`}</Typography>
        : shift ? <Typography variant="body2">{`${shift.name ?? "Ca"}, ${hhmm(shift.start)} – ${hhmm(shift.end)}`}</Typography> : null}
    </ErgDialog>
  );
}
