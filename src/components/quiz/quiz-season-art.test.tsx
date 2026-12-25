import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FinalResultScreen } from "@/components/quiz/final-result-screen";

import { QuizSeasonArt } from "./quiz-season-art";

const journey = { done: 1, total: 2, more: false, trainSlot: 7, stops: [{ number: 1, slot: 7, done: true }, { number: 2, slot: 8, done: false }] };
const season = { name: "Anh", time: "day" as const, station: { before: journey, after: journey, pending: true } };

describe("decoration that cannot be drawn", () => {
  it("leaves the plain line and the rest of the page when the art throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <>
        {/* A station without its journeys makes the banner throw while rendering. */}
        <QuizSeasonArt part="welcome" season={{ ...season, station: { before: {}, after: {} } as never }} />
        <button type="button">Nộp bài</button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Nộp bài" })).toBeTruthy();
    expect(screen.queryByTestId("noel-welcome")).toBeNull();
  });

  it("shows the plain progress line when the train picture does not load", () => {
    render(<QuizSeasonArt answered={1} fallback={<span>plain line</span>} part="rail" total={6} />);
    fireEvent.error(screen.getByTestId("noel-loco"));
    expect(screen.getByText("plain line")).toBeTruthy();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("drops pictures and station dots, and keeps the words, when the banner picture does not load", () => {
    render(<QuizSeasonArt part="welcome" season={season} />);
    const banner = screen.getByTestId("noel-welcome");
    expect(banner.querySelectorAll("[data-done]")).toHaveLength(2);
    fireEvent.error(banner.querySelector("img")!);
    expect(banner.querySelectorAll("[data-done], img")).toHaveLength(0);
    expect(screen.getByText("Lên tàu thôi, Anh!")).toBeTruthy();
  });
});

describe("the train picture on a phone", () => {
  it.each(["welcome", "arrival"] as const)("is as wide as its box on the %s banner, so no station is cut off", (part) => {
    render(<QuizSeasonArt part={part} season={season} />);
    const world = getComputedStyle(screen.getByTestId(`noel-${part}`).querySelector("img")!.parentElement!);
    expect(world.width).toBe("100%");
    expect(world.marginLeft).toMatch(/^(0|0px)?$/);
    expect(world.marginTop).toMatch(/^(0|0px)?$/);
  });
});

// The themes own their art; here only the routing, the rail's meaning and the fallbacks.
vi.mock("@/components/seasonal/new-year/thuyen/quiz", async () => {
  const { QuizRailFrame } = await import("@/components/seasonal/new-year/shared/quiz-rail");
  return {
    default: {
      Arrival: () => <p data-testid="ny-arrival" />,
      Welcome: ({ season }: { season: { name: string } }) => <p>Cố lên, {season.name}!</p>,
      Rail: ({ answered, total }: { answered: number; total: number }) => <QuizRailFrame answered={answered} total={total}>{`${answered}/${total}`}</QuizRailFrame>,
    },
  };
});

describe("New Year homework", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 30, 9) }));
  afterEach(() => vi.useRealTimers());
  const newYear = { theme: "new-year" as const, name: "An", time: "day" as const, station: null };
  const settle = () => act(() => vi.dynamicImportSettled());

  it("draws today's theme", async () => {
    render(<QuizSeasonArt part="welcome" season={newYear} />);
    await settle();
    expect(screen.getByText("Cố lên, An!")).toBeTruthy();
  });

  it("reads as a progress bar, and leaves the plain line when it cannot be drawn", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(<QuizSeasonArt answered={2} fallback={<span>plain line</span>} part="rail" theme="new-year" total={5} />);
    await settle();
    const bar = screen.getByRole("progressbar", { name: "Số câu đã làm" });
    expect([bar.getAttribute("aria-valuenow"), bar.getAttribute("aria-valuemax")]).toEqual(["2", "5"]);
    const unreadable = { valueOf: () => { throw new Error("cannot draw"); } } as never;
    rerender(<QuizSeasonArt answered={2} fallback={<span>plain line</span>} part="rail" theme="new-year" total={unreadable} />);
    expect(screen.getByText("plain line")).toBeTruthy();
  });

  it("is not shown with a locked result", async () => {
    const attempt = { totalScore: null, maxScore: 10, resultsAvailableAt: null } as never;
    render(<FinalResultScreen attempt={attempt} banner={<QuizSeasonArt part="arrival" season={newYear} />} onBackToList={() => {}} onRetry={() => {}} onReview={() => {}} onReviewQuestion={() => {}} questions={[]} resultDisplay={{} as never} />);
    await settle();
    expect(screen.getByTestId("result-locked")).toBeTruthy();
    expect(screen.queryByTestId("ny-arrival")).toBeNull();
  });
});
