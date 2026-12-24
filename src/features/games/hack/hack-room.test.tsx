import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HackRoomView } from "@/features/games/hack/hack-room";
import { ResultScreen } from "@/features/games/hack/screens/result-screen";
import { initialRoomViewState, type RoomViewState } from "@/features/games/room-state";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

const view = (state: Partial<RoomViewState>, retryNow = vi.fn()) =>
  render(<HackRoomView state={{ ...initialRoomViewState, connection: "open", ...state }} room={undefined} send={() => true} retryNow={retryNow} />);
const toGames = { href: "/student/games" };

describe("HackRoomView", () => {
  beforeEach(() => navigate.mockClear());

  it("asks before a student leaves during the countdown", () => {
    view({ phase: "COUNTDOWN", screen: "COUNTDOWN", countdownStartsAt: Date.now() + 3000 });
    fireEvent.click(screen.getByRole("button", { name: "Thoát trò chơi" }));
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Thoát" }));
    expect(navigate).toHaveBeenCalledWith(toGames);
  });

  it("lets a student out at once while the result is being closed", () => {
    view({ phase: "ENDING", screen: "QUESTION" });
    fireEvent.click(screen.getByRole("button", { name: "Thoát trò chơi" }));
    expect(navigate).toHaveBeenCalledWith(toGames);
  });

  it("offers the games page beside the retry when the room refuses the student", () => {
    const retryNow = vi.fn();
    view({ connection: "failed", error: { code: "ROOM_CLOSED", message: "The room is closed" } }, retryNow);
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Về trang trò chơi" }));
    expect(navigate).toHaveBeenCalledWith(toGames);
    expect(retryNow).not.toHaveBeenCalled();
  });
});

describe("ResultScreen on a phone", () => {
  const entry = { playerId: "p1", displayName: "An", stars: 10, coins: 5, total: 15, rank: 1, correctCount: 3, answeredCount: 5, longestStreak: 2 };

  it.each([
    { when: "with questions still wrong", weakQuestions: [{ questionId: "q1", title: "Phân số nào lớn hơn?", index: 0, wrongCount: 2 }] },
    { when: "with every question right", weakQuestions: [] },
  ])("always has a working way out ($when)", ({ weakQuestions }) => {
    const onLeave = vi.fn();
    render(<ResultScreen phone ended={{ final: [entry], me: { ...entry, weakQuestions } }} room={undefined} onLeave={onLeave} />);
    const exit = screen.getByRole("button", { name: "THOÁT" });
    expect(exit).toHaveProperty("disabled", false);
    fireEvent.click(exit);
    expect(onLeave).toHaveBeenCalledOnce();
  });
});
