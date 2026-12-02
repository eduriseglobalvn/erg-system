import { describe, expect, it } from "vitest";

import { questionGridLayout } from "@/components/quiz/question-grid-layout";

describe("questionGridLayout", () => {
  it.each([
    // Web cells take the player's fluid height inside the playing frame and stay 36px elsewhere.
    [20, "web", { columns: 6, cell: "var(--qp-grid-cell, 36px)", scroll: false, showGoTo: false }],
    [20, "phone", { columns: 5, cell: 48 }],
    [21, "web", { columns: 7, cell: "var(--qp-grid-cell, 36px)", gap: 6, fontSize: "caption", showGoTo: true }],
    [90, "phone", { columns: 8, cell: 38, gap: 4, scroll: true, showGoTo: true }],
    [150, "web", { columns: 7, scroll: true, showGoTo: true }],
    [5, "web", { columns: 6 }],
  ] as const)("(%i, %s)", (total, surface, expected) => {
    expect(questionGridLayout(total, surface)).toMatchObject(expected);
  });
});
