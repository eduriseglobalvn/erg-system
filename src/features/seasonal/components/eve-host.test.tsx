import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { setSeasonPreview, type SeasonPreview } from "@/domain/seasonal/season-preview";
import { noteServerDate } from "@/lib/server-clock";

import EveHost from "./eve-host";

const loadArt = vi.hoisted(() => vi.fn());
const shown = vi.hoisted(() => vi.fn());
const who = vi.hoisted(() => ({ staff: "gv1" as string | undefined, viewer: "hs1" }));
vi.mock("@/components/seasonal/new-year/eve/art", () => ({ loadEveArt: loadArt }));
vi.mock("@/platform/auth/api/auth-storage", () => ({ getAuthScope: () => ({ accountId: who.staff }) }));
vi.mock("@/platform/auth/api/elearning-viewer-session", () => ({ getCurrentElearningViewerSession: () => ({ id: who.viewer }) }));
vi.mock("@/domain/seasonal/new-year-season", async (original) => ({ ...(await original<object>()), greetingShown: shown }));
vi.mock("./eve-show", () => ({
  default: ({ zero, now, onDone }: { zero: number; now: () => number; onDone: () => void }) => (
    <div data-eve-scene role="dialog">
      <span>{Math.ceil((zero - now()) / 1000)}</span>
      <button onClick={onDone} type="button">Bỏ qua</button>
    </div>
  ),
}));

const ZERO = Date.UTC(2026, 11, 31, 17);
const scene = () => screen.queryByRole("dialog");
const fetchDate = vi.fn();
/** The server is `ahead` of the device. */
const server = (ahead = 0) => fetchDate.mockImplementation(async () => ({ headers: new Headers({ Date: new Date(Date.now() + ahead).toUTCString() }) }));
const wait = async (ms: number) => {
  await act(() => vi.advanceTimersByTimeAsync(ms));
  await act(() => vi.dynamicImportSettled());
};
/** Opens a page `seconds` before midnight by the device clock. */
async function open(seconds: number) {
  vi.setSystemTime(ZERO - seconds * 1000);
  noteServerDate(new Date().toUTCString());
  render(<EveHost />);
  await wait(0);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  who.staff = "gv1";
  window.history.replaceState(null, "", "/lms");
  vi.spyOn(Math, "random").mockReturnValue(0);
  vi.stubGlobal("fetch", fetchDate);
  server();
  loadArt.mockResolvedValue({});
});
afterEach(() => {
  document.body.innerHTML = "";
  setSeasonPreview(null, (url) => url);
  document.documentElement.removeAttribute("data-erg-quiz-active");
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("loads nothing on an ordinary day", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 26, 3));
  render(<EveHost />);
  await wait(10 * 60_000);
  expect(fetchDate).not.toHaveBeenCalled();
  expect(loadArt).not.toHaveBeenCalled();
});

it("notices the window on a page left open, and fetches ahead at its random minute", async () => {
  await open(3600);
  await wait(44 * 60_000);
  expect(fetchDate).not.toHaveBeenCalled();
  await wait(2 * 60_000);
  expect(fetchDate).toHaveBeenCalledExactlyOnceWith("/robots.txt", { cache: "no-store", method: "HEAD" });
  expect(loadArt).toHaveBeenCalledOnce();
  expect(scene()).toBeNull();
  await wait(14 * 60_000);
  expect(scene()).not.toBeNull();
});

it("opens ten seconds before midnight, marks it seen, and spends the greeting on closing", async () => {
  await open(20);
  await wait(9_000);
  expect(scene()).toBeNull();
  await wait(1_000);
  expect(scene()!.textContent).toContain("10");
  expect(localStorage.getItem("erg-eve-2027-01-01")).toBe('["gv1"]');
  shown.mockClear();
  act(() => screen.getByRole("button", { name: "Bỏ qua" }).click());
  expect(scene()).toBeNull();
  expect(shown).toHaveBeenCalledOnce();
  await wait(5_000);
  expect(scene()).toBeNull();
});

it.each([
  ["a student page, by the viewer's id", "/student", '["hs1"]', null],
  ["signed out, for this tab only", "/login", null, "1"],
])("remembers %s", async (_, path, local, session) => {
  who.staff = undefined;
  window.history.replaceState(null, "", path);
  await open(8);
  await wait(1000);
  expect(localStorage.getItem("erg-eve-2027-01-01")).toBe(local);
  expect(sessionStorage.getItem("erg-eve-2027-01-01")).toBe(session);
});

it.each([
  ["someone is typing", () => document.body.appendChild(document.createElement("textarea")).focus(), () => (document.activeElement as HTMLElement).blur()],
  ["a quiz is on", () => document.documentElement.setAttribute("data-erg-quiz-active", ""), () => document.documentElement.removeAttribute("data-erg-quiz-active")],
])("waits while %s, joins at 4 once free", async (_, busy, free) => {
  busy();
  await open(10);
  await wait(6_000);
  expect(scene()).toBeNull();
  free();
  await wait(1_000);
  expect(scene()!.textContent).toContain("3");
});

it("does not open for a tab that stayed hidden past midnight", async () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  await open(10);
  await wait(20_000);
  hidden.mockReturnValue(false);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  await wait(2_000);
  expect(scene()).toBeNull();
});

it("does not open on a device woken after midnight", async () => {
  await open(3600);
  vi.setSystemTime(ZERO + 30_000);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  await wait(5_000);
  expect(scene()).toBeNull();
});

it("goes by the server when the device is five minutes slow", async () => {
  server(5 * 60_000);
  await open(15 * 60);
  // 10 s before the server's midnight
  await wait(10 * 60_000 - 11_000);
  expect(scene()).toBeNull();
  await wait(1_000);
  expect(scene()!.textContent).toContain("10");
});

it("goes by the server when the device is already past midnight", async () => {
  server(-5 * 60_000);
  await open(-60);
  await wait(4 * 60_000 - 10_000);
  expect(scene()).not.toBeNull();
});

it("goes by the device when the server cannot be asked", async () => {
  fetchDate.mockRejectedValue(new Error("offline"));
  await open(20);
  await wait(10_000);
  expect(scene()).not.toBeNull();
});

it("tries the art again if it failed", async () => {
  loadArt.mockRejectedValueOnce(new Error("offline"));
  await open(20);
  await wait(11_000);
  expect(scene()).not.toBeNull();
});

it("opens by itself three seconds into a preview=fireworks page, once per page load", async () => {
  setSeasonPreview({ event: "tet", phase: "countdown", date: 31, live: true } as SeasonPreview, (url) => url);
  vi.setSystemTime(Date.UTC(2026, 11, 26, 3));
  const view = render(<EveHost />);
  await wait(2000);
  expect(scene()).toBeNull();
  await wait(1000);
  expect(scene()!.textContent).toContain("10");
  expect(localStorage.length).toBe(0);
  view.unmount();
  render(<EveHost />);
  await wait(10_000);
  expect(scene()).toBeNull();
});
