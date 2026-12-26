import { StrictMode, useEffect } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { EVE_LIVE } from "@/components/seasonal/new-year/shared/blocked";
import { greetingOwed, greetingShown, oweGreeting } from "@/domain/seasonal/new-year-season";
import { setSeasonPreview, type SeasonPreview } from "@/domain/seasonal/season-preview";

import { NewYearGreetingGate } from "./new-year-greeting-gate";

const loadArt = vi.hoisted(() => vi.fn(() => Promise.resolve({})));
vi.mock("@/components/seasonal/new-year/eve/art", () => ({ loadEveArt: loadArt }));
vi.mock("@/components/seasonal/new-year/shared/motion", async (original) => ({ ...(await original<object>()), loadDecoded: () => Promise.resolve() }));
const scene = vi.hoisted(() => ({ left: (): number => 0, throws: false }));
vi.mock("./eve-show", () => ({
  default: function Scene({ zero, now = Date.now, onDone, onShown }: { zero: number; now?: () => number; onDone: () => void; onShown?: () => void }) {
    useEffect(() => onShown?.(), [onShown]);
    if (scene.throws) throw new Error("no canvas");
    scene.left = () => zero - now();
    return (
      <div data-eve-scene>
        <button onClick={onDone} type="button">Tiếp tục</button>
      </div>
    );
  },
}));
const card = vi.hoisted(() => async (theme: string) => {
  const { GreetingPopup } = await import("@/components/seasonal/new-year/shared/greeting-popup");
  return {
    default: ({ onShown }: { onShown: () => void }) => (
      <GreetingPopup onShown={onShown}>{({ titleId, close }) => <p><span id={titleId}>Thiệp {theme}</span>{close}</p>}</GreetingPopup>
    ),
  };
});
vi.mock("@/components/seasonal/new-year/thuyen/greeting", () => card("thuyền"));
vi.mock("@/components/seasonal/new-year/mai/greeting", () => card("mai"));

const wait = async (ms: number) => {
  await act(() => vi.dynamicImportSettled());
  await act(() => vi.advanceTimersByTimeAsync(ms));
};
async function open() {
  const view = render(<NewYearGreetingGate accountId="hs1" name="Minh Anh" role="student" />, { wrapper: StrictMode });
  await wait(0);
  await wait(700);
  return view;
}
const ask = () => screen.queryByRole("dialog", { name: "Xem pháo hoa giao thừa nhé?" });
const greeting = (theme = "thuyền") => screen.queryByRole("dialog", { name: `Thiệp ${theme}` });
const button = (name: string) => screen.getByRole("button", { name });
async function answer(act_: () => unknown) {
  act(() => void act_());
  await wait(1000);
  await wait(700);
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 0, 1, 9) });
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  greetingShown();
  setSeasonPreview(null, (url) => url);
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-erg-quiz-active");
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("asks someone already signed in, with the art fetched meanwhile, and waits for the answer", async () => {
  await open();
  expect(ask()).not.toBeNull();
  expect(screen.getByText("Khoảng 30 giây.")).toBeTruthy();
  expect(screen.getByText("Bạn có thể tắt bất cứ lúc nào.")).toBeTruthy();
  expect(document.activeElement).toBe(button("Xem pháo hoa"));
  expect(loadArt).toHaveBeenCalled();
  await wait(60_000);
  expect(ask()).not.toBeNull();
});

it.each([
  ["Không", () => fireEvent.click(button("Không, xem lời chúc"))],
  ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
  ["a click outside", () => fireEvent.click(document.querySelector(".tet-scrim")!)],
])("gives the greeting after %s, and does not ask again", async (_, no) => {
  await open();
  await answer(no);
  expect(ask()).toBeNull();
  expect(greeting()).not.toBeNull();
  expect(document.querySelector("[data-eve-scene]")).toBeNull();
  cleanup();
  await open();
  expect(ask()).toBeNull();
  expect(greeting()).toBeNull();
});

it("plays the show on yes, ten seconds of countdown, and no card after it", async () => {
  oweGreeting();
  await open();
  await answer(() => fireEvent.click(button("Xem pháo hoa")));
  expect(scene.left()).toBeGreaterThan(8_000);
  expect(greeting()).toBeNull();
  await answer(() => button("Tiếp tục").click());
  expect(document.querySelector("[data-eve-scene]")).toBeNull();
  expect(greeting()).toBeNull();
  expect(greetingOwed()).toBe(false);
});

it("neither asks nor greets after it was watched at midnight; the next sign-in gets the card only", async () => {
  localStorage.setItem("erg-eve-2027-01-01", '["hs1"]');
  await open();
  expect(screen.queryByRole("dialog")).toBeNull();
  cleanup();
  oweGreeting();
  await open();
  expect(ask()).toBeNull();
  expect(greeting()).not.toBeNull();
});

it("asks on 2/1 too, with that day's card behind a no", async () => {
  vi.setSystemTime(new Date(2027, 0, 2, 9));
  await open();
  await answer(() => fireEvent.click(button("Không, xem lời chúc")));
  expect(greeting("mai")).not.toBeNull();
});

it("waits for a quiz to end", async () => {
  document.documentElement.setAttribute("data-erg-quiz-active", "");
  await open();
  await wait(5000);
  expect(screen.queryByRole("dialog")).toBeNull();
  document.documentElement.removeAttribute("data-erg-quiz-active");
  await wait(1000);
  expect(ask()).not.toBeNull();
});

it.each([
  ["the fireworks open by themselves", () => window.dispatchEvent(new Event(EVE_LIVE))],
  ["another tab answers", () => localStorage.setItem("erg-eve-2027-01-01", '["hs1"]')],
])("drops a waiting question when %s", async (_, happen) => {
  document.documentElement.setAttribute("data-erg-quiz-active", "");
  await open();
  act(() => void happen());
  document.documentElement.removeAttribute("data-erg-quiz-active");
  await wait(3000);
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("still works when storage throws", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  await open();
  await answer(() => fireEvent.click(button("Không, xem lời chúc")));
  expect(greeting()).not.toBeNull();
});

it("asks nothing when signed out", async () => {
  render(<NewYearGreetingGate accountId={undefined} role="student" />);
  await wait(2000);
  expect(screen.queryByRole("dialog")).toBeNull();
});

it.each([
  ["the show", "./eve-show", "Xem pháo hoa"],
  ["the question", "@/components/seasonal/new-year/eve/ask-card", null],
])("gives the card when %s cannot be fetched, and asks again next time", async (_, chunk, yes) => {
  vi.resetModules();
  vi.doMock(chunk, () => {
    throw new Error("chunk gone");
  });
  const { NewYearGreetingGate: Gate } = await import("./new-year-greeting-gate");
  render(<Gate accountId="hs1" role="student" />);
  await wait(0);
  await wait(700);
  if (yes) await answer(() => fireEvent.click(button(yes)));
  else await wait(700);
  expect(greeting()).not.toBeNull();
  expect(localStorage.getItem("erg-eve-2027-01-01")).toBeNull();
  // back on the home page before a reload: the card was given, nothing more
  cleanup();
  greetingShown();
  render(<Gate accountId="hs1" role="student" />);
  await wait(0);
  await wait(1400);
  expect(screen.queryByRole("dialog")).toBeNull();
  vi.doUnmock(chunk);
});

const playing = () => document.querySelector("[data-eve-scene]");
/** Opens the page and says yes. */
async function replay() {
  const view = await open();
  await answer(() => fireEvent.click(button("Xem pháo hoa")));
  expect(playing()).not.toBeNull();
  return view;
}

it("keeps a replay going, at the same moment, when the home page swaps layout", async () => {
  await replay();
  await wait(2_000);
  const left = scene.left();
  cleanup();
  await open();
  expect(playing()).not.toBeNull();
  expect(scene.left()).toBeLessThanOrEqual(left);
  expect(scene.left()).toBeGreaterThan(left - 2_000);
  await answer(() => button("Tiếp tục").click());
  cleanup();
  await open();
  expect(playing()).toBeNull();
});

it("holds a replay still while the app is in the background", async () => {
  await replay();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  const left = scene.left();
  await wait(30_000);
  expect(scene.left()).toBe(left);
  hidden.mockReturnValue(false);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  await wait(1_000);
  expect(scene.left()).toBe(left - 1_000);
  await answer(() => button("Tiếp tục").click());
});

it("drops a replay for another account", async () => {
  await replay();
  cleanup();
  localStorage.setItem("erg-eve-2027-01-01", '["hs1","hs2"]');
  render(<NewYearGreetingGate accountId="hs2" role="student" />);
  await wait(700);
  expect(playing()).toBeNull();
  cleanup();
  await open();
  expect(playing()).toBeNull();
});

it("counts as watched only once the show is on the screen", async () => {
  await replay();
  expect(localStorage.getItem("erg-eve-2027-01-01")).toBe('["hs1"]');
  await answer(() => button("Tiếp tục").click());
});

it("asks once per page load under preview=greeting, storing nothing", async () => {
  vi.setSystemTime(new Date(2026, 11, 26, 9));
  setSeasonPreview({ event: "tet", phase: "day", date: 1, time: null } as SeasonPreview, (url) => url);
  localStorage.setItem("erg-eve-2027-01-01", '["hs1"]');
  await open();
  expect(ask()).not.toBeNull();
  cleanup();
  // not answered yet: the other surface asks
  await open();
  await answer(() => fireEvent.click(button("Không, xem lời chúc")));
  expect(greeting()).not.toBeNull();
  cleanup();
  await open();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(sessionStorage.length).toBe(0);
  expect(localStorage.length).toBe(1);
});

it("ends a replay for good once the person has left the home page", async () => {
  oweGreeting();
  await replay();
  cleanup();
  await wait(60_000);
  await open();
  expect(playing()).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("gives the card when the replay throws", async () => {
  vi.resetModules();
  const { NewYearGreetingGate: Gate } = await import("./new-year-greeting-gate");
  scene.throws = true;
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(<Gate accountId="hs1" role="student" />);
  await wait(0);
  await wait(700);
  await answer(() => fireEvent.click(button("Xem pháo hoa")));
  scene.throws = false;
  expect(playing()).toBeNull();
  expect(greeting()).not.toBeNull();
});
