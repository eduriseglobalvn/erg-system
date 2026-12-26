import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { EveScene } from "./eve-scene";

const painter = vi.hoisted(() => ({ render: vi.fn(), resize: vi.fn(), setArt: vi.fn(), slowDown: vi.fn(), dispose: vi.fn(), show: () => ({}), stage: () => ({ w: 1366, h: 768, phone: false, sky: 400, numSize: 224, countTop: 60, numMid: 200 }) }));
const sound = vi.hoisted(() => vi.fn(() => ({ between: vi.fn(), close: vi.fn() })));
const loadArt = vi.hoisted(() => vi.fn());
const peekArt = vi.hoisted(() => vi.fn());
const create = vi.hoisted(() => vi.fn());
vi.mock("./paint", () => ({ createPainter: create }));
vi.mock("./sound", () => ({ createSound: sound }));
vi.mock("./art", () => ({ loadEveArt: loadArt, peekEveArt: peekArt }));

const ZERO = Date.UTC(2026, 11, 31, 17);
const eve = { id: "2027-01-01", at: ZERO, until: ZERO + 1, words: ["2027"], title: "Chúc mừng năm mới 2027" };
let clock = ZERO - 10_000;
const open = (onDone = vi.fn()) => render(<EveScene eve={eve} now={() => clock} onDone={onDone} zero={ZERO} />);
const step = (ms: number) =>
  act(async () => {
    clock += ms;
    await vi.advanceTimersByTimeAsync(ms);
  });

const reduceMotion = () => vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), addEventListener() {}, removeEventListener() {} }));

beforeEach(() => {
  clock = ZERO - 10_000;
  vi.useFakeTimers();
  vi.clearAllMocks();
  loadArt.mockResolvedValue({});
  peekArt.mockReturnValue(null);
  create.mockReturnValue(painter);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("is a dialog that counts down, then greets", async () => {
  open();
  expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe("true");
  expect(document.querySelector("[data-eve-scene] .eve-count b")?.textContent).toBe("10");
  await step(3000);
  expect(document.querySelector(".eve-count b")?.textContent).toBe("7");
  expect(screen.queryByRole("button", { name: "Tiếp tục" })).toBeNull();
  await step(30_000);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Tiếp tục" }));
});

it("closes on Escape only once and gives the focus back", async () => {
  const field = document.body.appendChild(document.createElement("input"));
  field.focus();
  const onDone = vi.fn();
  const view = open(onDone);
  expect(document.activeElement).toBe(screen.getByRole("dialog"));
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  // the page underneath is usable while the scene is still fading
  expect(document.activeElement).toBe(field);
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  expect(fireEvent.keyDown(field, { key: "Tab" })).toBe(true);
  await step(500);
  expect(onDone).toHaveBeenCalledOnce();
  view.unmount();
  expect(document.activeElement).toBe(field);
  expect(painter.dispose).toHaveBeenCalled();
  field.remove();
});

it("keeps Tab inside", () => {
  open();
  const dialog = screen.getByRole("dialog");
  for (let i = 0; i < 4; i++) {
    fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey: i > 2 });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(dialog);
  }
});

it("makes no sound until asked", async () => {
  open();
  await step(2000);
  expect(sound).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Bật tiếng" }));
  expect(sound).toHaveBeenCalledOnce();
  expect(screen.getByRole("button", { name: "Tắt tiếng" })).toBeTruthy();
});

it("runs no drawing loop under reduced motion", async () => {
  reduceMotion();
  const frames = vi.spyOn(window, "requestAnimationFrame");
  open();
  await step(15_000);
  expect(frames).not.toHaveBeenCalled();
  // one picture per counted second and the final still
  expect(painter.render.mock.calls.length).toBeLessThanOrEqual(13);
  expect(screen.getByRole("button", { name: "Tiếp tục" })).toBeTruthy();
});

it("still runs when the art cannot be fetched", async () => {
  loadArt.mockRejectedValue(new Error("offline"));
  open();
  await step(1000);
  expect(painter.setArt).not.toHaveBeenCalled();
  expect(painter.render).toHaveBeenCalled();
});

it("fades for half a second before it is done, once however often it is asked", async () => {
  const onDone = vi.fn();
  open(onDone);
  const skip = screen.getByRole("button", { name: "Bỏ qua" });
  fireEvent.click(skip);
  fireEvent.click(skip);
  const scene = document.querySelector("[data-eve-scene]")!;
  expect(scene.classList.contains("closing")).toBe(true);
  expect(scene.getAttribute("aria-modal")).toBeNull();
  await step(400);
  expect(onDone).not.toHaveBeenCalled();
  await step(100);
  expect(onDone).toHaveBeenCalledOnce();
});

it("is done at once under reduced motion", () => {
  reduceMotion();
  const onDone = vi.fn();
  open(onDone);
  fireEvent.click(screen.getByRole("button", { name: "Bỏ qua" }));
  expect(onDone).toHaveBeenCalledOnce();
});

it("tells a screen reader the seconds really left", async () => {
  clock = ZERO - 4_000;
  open();
  await step(1000);
  expect(document.querySelector(".eve-live")?.textContent).toBe("Giao thừa còn 4 giây");
});

it("offers no sound button under reduced motion, where it would do nothing", () => {
  reduceMotion();
  open();
  expect(screen.queryByRole("button", { name: "Bật tiếng" })).toBeNull();
  expect(screen.getByRole("button", { name: "Bỏ qua" })).toBeTruthy();
});

it("builds the stage once when the art is already here", async () => {
  const art = {};
  peekArt.mockReturnValue(art);
  open();
  await step(1000);
  expect(create.mock.calls[0]![1]).toBe(art);
  expect(painter.setArt).not.toHaveBeenCalled();
});

it("fetches the other picture when the screen is turned", async () => {
  const [upright, sideways] = [{}, {}];
  loadArt.mockResolvedValueOnce(upright).mockResolvedValue(sideways);
  open();
  await step(1000);
  act(() => void window.dispatchEvent(new Event("resize")));
  await step(500);
  expect(painter.setArt.mock.calls.map(([art]) => art)).toEqual([upright, sideways]);
  act(() => void window.dispatchEvent(new Event("resize")));
  await step(500);
  expect(painter.setArt).toHaveBeenCalledTimes(2);
});
