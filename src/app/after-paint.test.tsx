import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/components/pwa/global-pwa-banner", () => ({ GlobalPwaBanner: () => <p>banner</p> }));
const eve = vi.hoisted(() => ({ fails: false, throws: false, asked: 0 }));
vi.mock("@/features/seasonal/components/eve-host", () => {
  eve.asked++;
  if (eve.fails) throw new Error("chunk gone");
  return {
    default: () => {
      if (eve.throws) throw new Error("no canvas");
      return <p>eve</p>;
    },
  };
});

afterEach(() => vi.useRealTimers());

async function open(month: number) {
  vi.useFakeTimers({ now: new Date(2027, month, 1, 12) });
  vi.resetModules();
  const { default: AfterPaint } = await import("./after-paint");
  render(<AfterPaint />);
  await act(() => vi.dynamicImportSettled());
}

it("asks for no fireworks code out of season", async () => {
  await open(2);
  expect(screen.getByText("banner")).toBeTruthy();
  expect(eve.asked).toBe(0);
});

it("keeps the banner when the fireworks chunk fails", async () => {
  eve.fails = true;
  await open(11);
  expect(screen.getByText("banner")).toBeTruthy();
  expect(screen.queryByText("eve")).toBeNull();
  expect(eve.asked).toBe(1);
});

it("keeps the banner when the fireworks throw while drawing", async () => {
  eve.fails = false;
  eve.throws = true;
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  await open(11);
  expect(screen.getByText("banner")).toBeTruthy();
  expect(screen.queryByText("eve")).toBeNull();
});
