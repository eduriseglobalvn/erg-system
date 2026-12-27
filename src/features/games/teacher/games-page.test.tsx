import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { RoomSummary } from "@/features/games/game-types";
import { GamesView } from "@/features/games/teacher/games-page";

const room = { id: "r1", gameType: "CLIMB", status: "ENDED", className: "9A1", quizTitle: "Bài 1", durationMinutes: 10, accuracy: null, createdAt: "2026-12-27T14:23:00" } as RoomSummary;

it("names the other lessons of a mixed room under the first one", () => {
  const mixed = { ...room, id: "r2", quizTitle: "Bài 1 (+2 bài)", quizTitles: ["Bài 1", "Bài 2", "Bài 3"] };
  render(<GamesView rooms={[mixed, { ...room, quizTitles: ["Bài 1"] }, { ...room, id: "r3" }]} loading={false} onNew={vi.fn()} onPractice={() => undefined} onEnter={vi.fn()} onReplay={vi.fn()} />);
  expect(screen.getByText("Bài 2, Bài 3")).toBeInTheDocument();
  expect(screen.getAllByRole("cell", { name: "Bài 1" })).toHaveLength(2);
});
