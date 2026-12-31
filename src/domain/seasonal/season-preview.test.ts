import { afterEach, describe, expect, it, vi } from "vitest";

import { parsePreview, PREVIEW_STORE } from "./season-preview-url";

const dec = (day: number) => new Date(2026, 11, day, 9);

it.each([
  ["?event=tet&preview=countdown", { event: "tet", phase: "countdown", date: 30, time: null }],
  ["?event=tet&preview=tet-countdown&day=1&time=evening", { event: "tet", phase: "countdown", date: 31, time: "evening" }],
  ["?event=tet&preview=countdown&day=3", { event: "tet", phase: "countdown", date: 29, time: null }],
  ["?event=tet", { event: "tet", phase: "day", date: 1, time: null }],
  ["?event=tet&preview=greeting&day=3", { event: "tet", phase: "day", date: 3, time: null }],
  ["?event=tet&day=9", { event: "tet", phase: "day", date: 1, time: null }],
  ["?event=tet&time=morning", { event: "tet", phase: "day", date: 1, time: "day" }],
  ["?event=tet&time=day", { event: "tet", phase: "day", date: 1, time: "day" }],
  ["?event=tet&time=night", { event: "tet", phase: "day", date: 1, time: "evening" }],
  ["?event=tet&time=noon", { event: "tet", phase: "day", date: 1, time: null }],
  ["?event=noel&day=2", { event: "noel", phase: "day", date: 0, time: null }],
  ["?event=off", { event: "off", phase: "day", date: 0, time: null }],
  ["?event=tet&preview=fireworks", { event: "tet", phase: "countdown", date: 31, time: null, live: true }],
  ["?event=noel&preview=fireworks", { event: "noel", phase: "day", date: 0, time: null }],
  ["?event=tet&preview=countdown&day=5", { event: "tet", phase: "countdown", date: 27, time: null }],
  ["?event=tet&preview=countdown&day=4", { event: "tet", phase: "countdown", date: 28, time: null }],
  ["?event=tet&preview=countdown&day=6", { event: "tet", phase: "countdown", date: 30, time: null }],
  ["?event=tet&preview=greeting&day=5", { event: "tet", phase: "day", date: 1, time: null }],
  ["?event=tet-am", { event: "tet-am", phase: "day", date: 0, time: null }],
  ["?event=tet-am&preview=greeting&day=3&time=night", { event: "tet-am", phase: "day", date: 2, time: "evening" }],
  ["?event=tet-am&preview=countdown", { event: "tet-am", phase: "countdown", date: -2, time: null }],
  ["?event=tet-am&preview=countdown&day=5", { event: "tet-am", phase: "countdown", date: -5, time: null }],
  ["?event=tet-am&preview=fireworks", { event: "tet-am", phase: "day", date: 0, time: null }],
  ["?event=easter", null],
  ["?preview=countdown&day=1", null],
  ["?tet=day&noel=day&tetngay=2", null],
])("reads %s", (search, preview) => {
  expect(parsePreview(search)).toEqual(preview);
});

describe("a page load", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    sessionStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  // Read once per page load, so every case loads the modules again.
  async function load(url: string, { referrer = "", date = dec(23) } = {}) {
    vi.useFakeTimers({ toFake: ["Date"], now: date });
    vi.spyOn(document, "referrer", "get").mockReturnValue(referrer);
    window.history.replaceState(null, "", url);
    vi.resetModules();
    const previewUrl = await import("./season-preview-url");
    previewUrl.startSeasonPreview(() => true);
    const { activeSeason, activeNewYearPhase } = await import("./new-year-season");
    const { activeNoelPhase } = await import("./noel-season");
    const { activeNewYearTheme } = await import("./new-year-theme");
    const { newYearDate } = await import("./new-year-date");
    const { keepPreview } = await import("./season-preview");
    const phase = activeNewYearPhase();
    return { season: activeSeason(), noel: activeNoelPhase(), theme: activeNewYearTheme(), date: phase && newYearDate(phase, new Date()).getDate(), keepPreview };
  }

  it("follows the params signed out, and today's date without them", async () => {
    expect(await load("/?event=tet&day=2")).toMatchObject({ season: "new-year", noel: null, theme: "mai", date: 2 });
    expect(await load("/?event=tet&preview=countdown&day=1", { date: new Date(2027, 0, 2) })).toMatchObject({ season: "new-year", theme: "mai", date: 31 });
    expect(await load("/?event=noel&preview=countdown", { date: new Date(2027, 5, 1) })).toMatchObject({ season: "noel", noel: "countdown" });
    expect(await load("/?event=off")).toMatchObject({ season: null });
    expect(await load("/")).toMatchObject({ season: "noel", noel: "countdown" });
  });

  it("returns to the real theme once the params are removed from the address", async () => {
    await load("/?event=tet");
    window.dispatchEvent(new Event("pagehide"));
    // Edited address: no referrer, and the parked value is gone for a later reload too.
    expect(await load("/teacher")).toMatchObject({ season: "noel" });
    expect(await load("/teacher", { referrer: `${location.origin}/teacher` })).toMatchObject({ season: "noel" });
    expect(window.location.search).toBe("");
  });

  it("puts the params back after a full-page move made by the app, not after an outside link", async () => {
    sessionStorage.setItem(PREVIEW_STORE, "event=tet&day=3");
    expect(await load("/admin?tab=a#x", { referrer: "https://auth.erg.edu.vn/" })).toMatchObject({ season: "new-year", theme: "mai" });
    expect(window.location.href.replace(window.location.origin, "")).toBe("/admin?tab=a&event=tet&day=3#x");
    expect(sessionStorage.getItem(PREVIEW_STORE)).toBeNull();
    sessionStorage.setItem(PREVIEW_STORE, "event=tet");
    expect(await load("/admin", { referrer: "https://erg.edu.vn.example.com/" })).toMatchObject({ season: "noel" });
  });

  it("adds the params to an address built for another host, only while previewing", async () => {
    const { keepPreview } = await load("/login?redirect=%2Fadmin&event=tet&day=2");
    expect(keepPreview("https://lms.erg.edu.vn/admin")).toBe("https://lms.erg.edu.vn/admin?event=tet&day=2");
    expect(keepPreview("/x?a=1#h")).toBe("/x?a=1&event=tet&day=2#h");
    expect(keepPreview("/x?event=noel")).toBe("/x?event=noel");
    window.history.replaceState(null, "", "/login");
    expect(keepPreview("/x")).toBe("/x");
  });
});
