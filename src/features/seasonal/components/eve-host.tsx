/*
 * The fireworks at midnight, on any page. Mounted in December to February (app/after-paint); it waits for the last
 * quarter hour, fetches the show ahead, and opens it only over a visible page nobody is busy on, before 00:00.
 */
import { useEffect, useState, type ComponentProps } from "react";

import { loadEveArt } from "@/components/seasonal/new-year/eve/art";
import { isPhone } from "@/components/seasonal/new-year/eve/stage";
import { blocked, EVE_LIVE } from "@/components/seasonal/new-year/shared/blocked";
import { eveAt, markEveSeen, previewEve, type Eve } from "@/domain/seasonal/new-year-eve";
import { greetingShown, softImport } from "@/domain/seasonal/new-year-season";
import { activePreview } from "@/domain/seasonal/season-preview";
import { noteServerDate, serverNow } from "@/lib/server-clock";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { resolveCurrentPortal } from "@/platform/auth/api/auth-token-storage";
import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";
import { canonicalWorkspaceForPath } from "@/platform/workspaces/workspace-route";
import { subscribeSeasonClock } from "@/themes/use-noel-phase";

import type EveShow from "./eve-show";

const MINUTE = 60_000;
/** preview=fireworks plays once per page load. */
let previewed = false;

type Live = ComponentProps<typeof EveShow> & { Show: typeof EveShow };

/** The account the greeting gate of this page would be given; "" signed out. */
function watcher() {
  const portal = resolveCurrentPortal();
  const student = portal === "elearning" || canonicalWorkspaceForPath(location.pathname) === "STUDENT";
  return (student ? getCurrentElearningViewerSession()?.id : getAuthScope(portal).accountId) ?? "";
}

function watch(open: (live: Live | null) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let Show: typeof EveShow | undefined;
  let loading = false;
  let opened = "";
  // Everyone asks the time at their own minute of 23:00-23:10, and fetches the art at their own of 23:45-23:58.
  const askJitter = Math.random() * 10 * MINUTE;
  const artJitter = Math.random() * 13 * MINUTE;
  const openedAt = Date.now();
  let asked = "";
  let asking = false;
  let retryAt = 0;
  let off = false;
  let previewAt = 0;

  /* By the device clock, early enough that a slow one is still ahead of midnight. */
  const askTime = () => {
    const device = Date.now();
    // Forty minutes on top of eveAt's twenty: the last hour before midnight.
    const eve = eveAt(device + 40 * MINUTE);
    if (!eve || eve.id === asked || asking || device < retryAt || device >= eve.at + 10 * MINUTE) return;
    const hour = eve.at - 60 * MINUTE;
    if (openedAt <= hour && device < hour + askJitter) return;
    asking = true;
    // A HEAD that no cache answers carries the server's time.
    fetch("/robots.txt", { cache: "no-store", method: "HEAD" }).then(
      (response) => {
        asking = false;
        asked = eve.id;
        noteServerDate(response.headers.get("Date"));
        if (!off) look();
      },
      () => {
        asking = false;
        // Under a minute, so the next minute tick is past it.
        retryAt = Date.now() + 0.8 * MINUTE;
      },
    );
  };

  const load = () => {
    if (loading) return;
    loading = true;
    Promise.all([softImport(() => import("./eve-show")), loadEveArt(isPhone(window.innerWidth, window.innerHeight))]).then(
      ([module]) => {
        Show = module.default;
      },
      () => {
        loading = false;
      },
    );
  };
  const later = (ms: number) => {
    timer = setTimeout(look, ms);
  };

  function show(eve: Eve, zero: number, clock: () => number) {
    markEveSeen(eve.id, watcher());
    greetingShown();
    window.dispatchEvent(new Event(EVE_LIVE));
    open({ Show: Show!, eve, zero, now: clock, onDone: () => (greetingShown(), open(null)) });
  }

  function look() {
    clearTimeout(timer);
    if (activePreview?.live && !previewed) {
      load();
      previewAt ||= Date.now() + 3000;
      if (Date.now() < previewAt) return later(previewAt - Date.now());
      if (document.hidden || !Show || blocked()) return later(1000);
      previewed = true;
      return show(previewEve(), Date.now() + 10_000, Date.now);
    }
    askTime();
    const now = serverNow();
    const eve = eveAt(now);
    // Past midnight is too late: the home page asks instead.
    if (!eve || eve.id === opened || now >= eve.at) return;
    const fetchAt = eve.at - 15 * MINUTE + artJitter;
    if (now < fetchAt) return later(fetchAt - now);
    load();
    const wait = eve.at - 10_000 - now;
    if (wait > 0) return later(wait);
    if (document.hidden || !Show || blocked()) return later(1000);
    opened = eve.id;
    show(eve, eve.at, serverNow);
  }

  // Every minute, and when the tab or the device comes back.
  const unsubscribe = subscribeSeasonClock(look);
  look();
  return () => {
    off = true;
    clearTimeout(timer);
    unsubscribe();
  };
}

export default function EveHost() {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => watch(setLive), []);
  if (!live) return null;
  const { Show, ...props } = live;
  return <Show {...props} />;
}
