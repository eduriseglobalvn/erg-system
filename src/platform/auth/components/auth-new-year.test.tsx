import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const reducedMotion = vi.hoisted(() => ({ on: false }));
vi.mock("@/lib/platform", async (original) => ({ ...(await original<object>()), prefersReducedMotion: () => reducedMotion.on }));

// The theme draws; this file checks what it is given.
vi.mock("@/components/seasonal/new-year/mai/login", () => ({ default: ({ greeting }: { greeting: string }) => <p data-testid="new-year-scene">{greeting}</p> }));
vi.mock("@/components/seasonal/new-year/mai/leave", () => ({ default: () => <div data-testid="new-year-leave" /> }));

// The season is read by module state, so each case loads the modules again on its own date.
beforeEach(() => vi.resetModules());
afterEach(() => {
  reducedMotion.on = false;
  vi.useRealTimers();
});
const on = (month: number, day: number) => vi.useFakeTimers({ now: new Date(month === 12 ? 2026 : 2027, month - 1, day, 9), shouldAdvanceTime: true });

async function backdrop() {
  const { AuthPageBackdrop } = await import("./auth-page-layout");
  return render(<AuthPageBackdrop signIn><section>form</section></AuthPageBackdrop>);
}

it.each([
  [12, 29, "Còn 3 ngày nữa là đến năm 2027"],
  [12, 30, "Còn 2 ngày nữa là đến năm 2027"],
  [12, 31, "Còn 1 ngày nữa là đến năm 2027"],
  [1, 1, "Chúc mừng năm mới 2027"],
])("greets on %i/%i with the days left or the new year", async (month, day, title) => {
  on(month, day);
  await backdrop();
  expect((await screen.findByTestId("new-year-scene", undefined, { timeout: 15_000 })).textContent).toContain(title);
  expect(screen.getByRole("main").getAttribute("data-new-year")).toBe(`${day}day`);
});

it.each([[12, 30, "#A8322A"], [3, 10, "#0071E3"]])("gives the form on %i/%i its season's primary", async (month, day, primary) => {
  on(month, day);
  const { AuthPageBackdrop } = await import("./auth-page-layout");
  const { createTheme, ThemeProvider, useTheme } = await import("@mui/material/styles");
  const Probe = () => <p data-testid="primary">{useTheme().palette.primary.main}</p>;
  render(<ThemeProvider theme={createTheme({ palette: { primary: { main: "#0071E3" } } })}><AuthPageBackdrop><Probe /></AuthPageBackdrop></ThemeProvider>);
  expect(screen.getByTestId("primary").textContent).toBe(primary);
});

it("leaves the Christmas and the everyday backdrop alone", async () => {
  on(12, 23);
  await backdrop();
  expect(await screen.findByText("Giáng sinh an lành!", undefined, { timeout: 15_000 })).toBeTruthy();
  expect(screen.queryByTestId("new-year-scene")).toBeNull();
});

it.each([
  ["away from sign-in", false, 1],
  ["on sign-in, which has its station instead", true, 0],
])("draws the Christmas village %s", async (_name, signIn, villages) => {
  on(12, 23);
  const { AuthPageBackdrop } = await import("./auth-page-layout");
  const { noel } = await import("@/themes/erg-seasonal-noel");
  const { container } = render(<AuthPageBackdrop signIn={signIn}><section>form</section></AuthPageBackdrop>);
  // The greeting comes from the same chunk as the village, so by then the village is decided.
  await screen.findByText("Giáng sinh an lành!", undefined, { timeout: 15_000 });
  if (signIn) await screen.findByTestId("noel-sign-in-train", undefined, { timeout: 15_000 });
  expect(container.querySelectorAll(`img[src="${noel.scene}"]`)).toHaveLength(villages);
});

it.each([[12, 21, "Giáng sinh an lành!"], [12, 28, "new-year-scene"]])("keeps what is typed when the season starts on a form opened on %i/%i", async (month, day, sign) => {
  on(month, day);
  const { AuthPageBackdrop } = await import("./auth-page-layout");
  render(<AuthPageBackdrop signIn><input aria-label="tên" /></AuthPageBackdrop>);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "an" } });
  vi.setSystemTime(new Date(2026, month - 1, day + 1, 9));
  act(() => vi.advanceTimersByTime(60_000));
  if (sign === "new-year-scene") await screen.findByTestId(sign, undefined, { timeout: 15_000 });
  else await screen.findByText(sign, undefined, { timeout: 15_000 });
  expect(screen.getByRole("textbox")).toBe(input);
  expect((input as HTMLInputElement).value).toBe("an");
});

it("shows no scene out of season", async () => {
  on(3, 10);
  await backdrop();
  expect(screen.getByRole("main").hasAttribute("data-new-year")).toBe(false);
  expect(screen.queryByTestId("new-year-scene")).toBeNull();
});

it.each([
  [12, 23, "noel-handover"],
  [12, 30, "new-year-leave"],
])("hands over after a sign-in on %i/%i with that season's picture, then leaves", async (month, day, testId) => {
  on(month, day);
  const { NoelHandoverHost, preloadNoelHandover, startNoelHandover } = await import("@/components/seasonal/noel-handover-store");
  render(<NoelHandoverHost />);
  await preloadNoelHandover();
  act(() => startNoelHandover());
  expect(screen.getByTestId(testId)).toBeTruthy();
  act(() => vi.advanceTimersByTime(1200));
  expect(screen.queryByTestId(testId)).toBeNull();
});

it("hands over nothing out of season or with reduced motion", async () => {
  for (const [month, day, reduced] of [[3, 10, false], [12, 30, true]] as const) {
    vi.resetModules();
    on(month, day);
    reducedMotion.on = reduced;
    const { startNoelHandover, useNoelHandover } = await import("@/components/seasonal/noel-handover-store");
    const hook = renderHook(() => useNoelHandover());
    act(() => startNoelHandover());
    expect(hook.result.current).toBe(false);
  }
});

// The lunar preview's first day is date 0.
it("keeps the season's page on the first lunar day of a preview", async () => {
  on(3, 10);
  const { setSeasonPreview } = await import("@/domain/seasonal/season-preview");
  setSeasonPreview({ event: "tet-am", phase: "day", date: 0, time: null, setTime: () => {} }, (url) => url);
  await backdrop();
  expect(screen.getByRole("main").getAttribute("data-new-year")).toBe("0day");
});
