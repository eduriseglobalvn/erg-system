import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
