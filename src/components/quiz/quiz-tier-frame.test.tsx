import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { QuizTierFrame } from "./quiz-tier-frame";

describe("QuizTierFrame on a page that scrolls", () => {
  it("moves with the page, so it never lies over the back bar or under the sticky title", () => {
    render(<QuizTierFrame scrolls tier="vang"><p>Bài làm</p></QuizTierFrame>);
    const frame = screen.getByTestId("quiz-tier-frame");
    expect(getComputedStyle(frame.lastElementChild!).position).toBe("absolute");
    expect(getComputedStyle(frame).position).toBe("relative");
  });
});
