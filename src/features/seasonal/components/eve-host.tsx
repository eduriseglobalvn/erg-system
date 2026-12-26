/*
 * The fireworks at midnight, on any page. Mounted in December to February (app/after-paint); it waits for the last
 * quarter hour, fetches the show ahead, and opens it only over a visible page nobody is busy on, before 00:00.
 */
import { useEffect, useState, type ComponentProps } from "react";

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

import { EveBoundary } from "./eve-boundary";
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
  let artLoading = false;
  let artReady = false;
  let opened = "";
  // Everyone asks the time at their own minute of 23:00-23:10, and fetches the art at their own of 23:45-23:58.
  const askJitter = Math.random() * 10 * MINUTE;
  const artJitter = Math.random() * 13 * MINUTE;
  const openedAt = Date.now();
  /** The eve whose time is asked, or being asked. */
  let asked = "";
  let retryAt = 0;
  let off = false;
  let previewAt = 0;

  /* By the device clock, early enough that a slow one is still ahead of midnight. */
  const askTime = () => {
    const device = Date.now();
    const eve = eveAt(device);
    if (!eve || eve.id === asked || device < retryAt || device >= eve.at + 10 * MINUTE) return;
    const hour = eve.at - 60 * MINUTE;
    if (openedAt <= hour && device < hour + askJitter) return;
    asked = eve.id;
    // A HEAD that no cache answers carries the server's time.
    fetch("/robots.txt", { cache: "no-store", method: "HEAD" }).then(
      (response) => {
        noteServerDate(response.headers.get("Date"));
        if (!off) look();
      },
      () => {
        asked = "";
        // Under a minute, so the next minute tick is past it.
        retryAt = Date.now() + 0.8 * MINUTE;
      },
    );
  };

  // Nothing of the show is downloaded before this. The code and the art each try again if they fail.
  const load = () => {
    if (!loading) {
      loading = true;
      softImport(() => import("./eve-show")).then(
        (module) => {
          Show = module.default;
        },
        () => {
          loading = false;
        },
      );
    }
    if (artLoading) return;
    artLoading = true;
    softImport(() => import("@/components/seasonal/new-year/eve/art"))
      .then((module) => module.loadEveArt())
      .then(
        () => {
          artReady = true;
        },
        () => {
          artLoading = false;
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
      // the scene can run without the art: ten seconds is long enough to wait for it
      if (document.hidden || !Show || (!artReady && Date.now() < previewAt + 10_000) || blocked()) return later(1000);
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
    // from five seconds before midnight a missing picture no longer holds the show back
    if (document.hidden || !Show || (!artReady && now < eve.at - 5_000) || blocked()) return later(1000);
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

function Host() {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => watch(setLive), []);
  if (!live) return null;
  const { Show, ...props } = live;
  return <Show {...props} />;
}

// The boundary sits here, not at the mount point: a module shared with the app shell's chunk list costs shell bytes.
export default function EveHost() {
  return (
    <EveBoundary>
      <Host />
    </EveBoundary>
  );
}
