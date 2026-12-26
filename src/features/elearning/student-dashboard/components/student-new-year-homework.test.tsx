import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { StudentNewYearListSlot } from "@/features/elearning/student-dashboard/components/student-new-year-slot";
import { usePlayerSeason } from "@/features/lcms/quiz/player/use-player-season";

vi.mock("@/components/seasonal/new-year/thuyen/quiz", () => ({ default: { ListBand: () => <p data-testid="ny-list-band" /> } }));

const at = { done: 6, total: 8, more: false, trainSlot: 0, stops: [] };
const season = { theme: "new-year" as const, name: "An", station: { before: at, after: at, pending: false } };

describe("New Year homework slots", () => {
  afterEach(() => vi.useRealTimers());

  it("puts the ground under the question only, and leaves the page colour alone", () => {
    const run = (playing: boolean) => renderHook(() => usePlayerSeason(season, { answered: 0, total: 5, handedIn: false, playing, phone: false })).result.current;
    expect(run(false).ground).toBeUndefined();
    expect(run(true).ground).toBeTruthy();
    expect(run(true).pageStyle).toBeUndefined();
  });

  it.each([[new Date(2026, 11, 28), 8, false], [new Date(2026, 11, 30), 8, true], [new Date(2026, 11, 30), 0, false]])("shows the list band on %s with %i assignments: %s", async (today, total, shown) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(today);
    render(<StudentNewYearListSlot done={0} more={false} phone={false} total={total} />);
    await act(() => vi.dynamicImportSettled());
    expect(screen.queryByTestId("ny-list-band") !== null).toBe(shown);
  });
});
