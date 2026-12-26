import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useStaffSeasonIcons } from "@/components/seasonal/use-staff-season-icons";
import { softChunks, softImport } from "@/domain/seasonal/new-year-season";

import { loadPart, peekPart, usePart } from "./pack";
import { splitGreeting, GreetingLine } from "./shared/greeting-line";

vi.mock("./thuyen/login", () => ({ default: "thuyen login" }));
vi.mock("./mai/login", () => ({ default: "mai login" }));
vi.mock("./san/login", () => {
  throw new Error("chunk gone");
});
vi.mock("./thuyen/chrome", () => ({
  default: { icons: { home: () => <svg data-testid="tet-home" /> }, staff: (time: string) => ({ sidebarSx: { time }, dockSx: {}, tileSx: { icon: {}, badge: {} } }) },
}));

const settle = () => act(() => vi.dynamicImportSettled());
beforeEach(() => vi.useFakeTimers({ now: new Date(2027, 0, 1, 23, 59) }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("hands out today's theme, swaps at midnight and drops a chunk that fails", async () => {
  const seen: unknown[] = [];
  const hook = renderHook(() => {
    const part = usePart("login");
    seen.push(part);
    return part;
  });
  await settle();
  expect(hook.result.current).toBe("thuyen login");
  await act(() => vi.advanceTimersByTimeAsync(61_000));
  await settle();
  expect(hook.result.current).toBe("mai login");
  // 1/1 -> 2/1: the old scene stays until the new one is here, with no gap.
  expect(seen.slice(seen.indexOf("thuyen login"))).not.toContain(undefined);

  await act(() => loadPart("login", "san"));
  expect(peekPart("login", "san")).toBeNull();
  expect(softChunks.loading).toBe(0);
});

it("dresses the staff menu in the theme's icons and follows the clock", async () => {
  vi.setSystemTime(new Date(2026, 11, 30, 17, 59));
  const hook = renderHook(() => useStaffSeasonIcons("/teacher/home"));
  await settle();
  const groups = hook.result.current!.withIcons([{ label: "", items: [{ label: "Tổng quan", path: "/a", icon: "old" }, { label: "Lạ", path: "/b", icon: "old" }] }] as never);
  render(<>{groups[0]!.items.map((item) => <div key={item.path}>{item.icon}</div>)}</>);
  expect(screen.getByTestId("tet-home")).toBeTruthy();
  expect(screen.getByText("old")).toBeTruthy();
  expect(hook.result.current!.sidebarSx).toEqual({ time: "day" });
  await act(() => vi.advanceTimersByTimeAsync(61_000));
  expect(hook.result.current!.sidebarSx).toEqual({ time: "evening" });
  expect(renderHook(() => useStaffSeasonIcons("/student")).result.current).toBeNull();
});

it("keeps each half of the greeting, and the year, together", () => {
  expect(splitGreeting("Còn 12 ngày nữa là đến năm 2027")).toEqual(["Còn 12 ngày nữa", "là đến năm\u00a02027"]);
  render(<GreetingLine font="ny-title-san" text="Chúc mừng năm mới 2027" />);
  expect([...document.querySelectorAll(".tg")].map((group) => group.textContent)).toEqual(["Chúc mừng", "năm mới\u00a02027"]);
  expect(document.querySelector(".tn")!.textContent).toBe("2027");
});

it("counts a soft chunk while it loads, and not after it arrived or failed", async () => {
  for (const load of [() => Promise.resolve(1), () => Promise.reject(new Error("gone"))]) {
    const job = softImport(load).catch(() => undefined);
    expect(softChunks.loading).toBe(1);
    await job;
    expect(softChunks.loading).toBe(0);
  }
});
