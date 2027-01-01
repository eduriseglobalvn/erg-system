/*
 * ?event=tet|tet-am|noel|off&preview=countdown|greeting|fireworks&day=N&time=day|morning|evening|night
 * `day`: days left of a countdown (1-5), else the day of the greeting (1-3).
 * For anyone with the link while signed out; signed in, only for an admin (season-preview-access decides).
 * Loaded before the first render, only for a URL with the params or right after a page that had them.
 */
import { activePreview, setSeasonPreview, type SeasonPreview } from "./season-preview";

export const PREVIEW_STORE = "erg-event-params";

function timeOf(query: URLSearchParams): SeasonPreview["time"] {
  const time = query.get("time") ?? "";
  return /^(day|morning)$/.test(time) ? "day" : /^(evening|night)$/.test(time) ? "evening" : null;
}

export function parsePreview(search: string): Omit<SeasonPreview, "setTime"> | null {
  const query = new URLSearchParams(search);
  const event = (query.get("event") ?? "") as SeasonPreview["event"];
  if (!/^(tet|tet-am|noel|off)$/.test(event)) return null;
  // The fireworks: 31/12 as it looks, and the show on top of it.
  const live = event === "tet" && query.get("preview") === "fireworks";
  const phase = live || query.get("preview")?.endsWith("countdown") ? "countdown" : "day";
  const day = Number(query.get("day"));
  // The January date of a greeting, the days left of a countdown.
  const n = live ? 1 : Number.isInteger(day) && day >= 1 && day <= (phase === "day" ? 3 : 5) ? day : phase === "day" ? 1 : 2;
  const date = event === "tet" ? (phase === "day" ? n : 32 - n) : event === "tet-am" ? (phase === "day" ? n - 1 : -n) : 0;
  return { event, phase, date, time: timeOf(query), ...(live && { live }) };
}

/** The preview params of the current URL, "" without `event`. */
function current() {
  const query = new URLSearchParams(location.search);
  if (!query.has("event")) return "";
  // Keep in step with retainSearchParams in routes/portals/route-shared.
  return new URLSearchParams([...query].filter(([key]) => ["event", "preview", "day", "time"].includes(key))).toString();
}

const append = (url: string, params: string) => url.replace(/(?=#)|$/, (url.includes("?") ? "&" : "?") + params);

function keep(url: string) {
  const params = current();
  return params && !/[?&]event=/.test(url) ? append(url, params) : url;
}

/*
 * Full-page moves made by the app drop the query. It is parked on the way out and put back, once, only when we arrived
 * from an ERG page: an edited or typed address has no referrer, so it shows today's real theme.
 */
function carryOver() {
  try {
    const stored = sessionStorage.getItem(PREVIEW_STORE);
    sessionStorage.removeItem(PREVIEW_STORE);
    const from = document.referrer;
    if (stored && !current() && (from.startsWith(`${location.origin}/`) || /^https:\/\/([\w-]+\.)*erg\.edu\.vn\//.test(from))) {
      history.replaceState(history.state, "", append(location.pathname + location.search + location.hash, stored));
    }
    window.addEventListener("pagehide", () => {
      const params = current();
      if (params) sessionStorage.setItem(PREVIEW_STORE, params);
    });
  } catch {
    // storage blocked: the preview just does not survive a full-page move
  }
}

function writeTime(time: SeasonPreview["time"]) {
  const url = new URL(location.href);
  if (time) url.searchParams.set("time", time);
  else url.searchParams.delete("time");
  return url.pathname + url.search + url.hash;
}

function setTime(look: "auto" | "day" | "evening") {
  const time = look === "auto" ? null : look;
  activePreview!.time = time;
  // The router patches replaceState, so it sees the new search and retains it.
  history.replaceState(history.state, "", writeTime(time));
}

/** Back or Forward restores an entry with an older `time`: the last pick holds, and the address follows it. */
function holdTime() {
  if (!activePreview || !current() || timeOf(new URLSearchParams(location.search)) === activePreview.time) return;
  // Unpatched: the router's own popstate listener, added after this one, reads the corrected address.
  History.prototype.replaceState.call(history, history.state, "", writeTime(activePreview.time));
}

/** Returns the check to run again whenever the sign-in changes. */
export function startSeasonPreview(allowed: () => boolean) {
  carryOver();
  window.addEventListener("popstate", holdTime);
  const update = () => {
    const parsed = allowed() ? parsePreview(location.search) : null;
    // A running preview is kept: it holds the picks.
    setSeasonPreview(parsed && (activePreview ?? { ...parsed, setTime }), keep);
    window.dispatchEvent(new Event("season"));
  };
  update();
  return update;
}
