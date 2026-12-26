import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HackRoomView } from "@/features/games/hack/hack-room";
import { PlayScreen } from "@/features/games/hack/screens/play-screen";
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

describe("ResultScreen", () => {
  it("does not praise a student who answered nothing", () => {
    const idle = { playerId: "p1", displayName: "An", stars: 0, coins: 0, total: 0, rank: 1, correctCount: 0, answeredCount: 0, longestStreak: 0 };
    render(<ResultScreen phone={false} ended={{ final: [idle], me: { ...idle, weakQuestions: [] } }} room={undefined} onLeave={vi.fn()} />);
    expect(screen.getByText("BẠN CHƯA TRẢ LỜI CÂU NÀO")).toBeTruthy();
    expect(screen.queryByText(/LÀM ĐÚNG HẾT/)).toBeNull();
  });
});

describe("PlayScreen", () => {
  const me = { playerId: "me", displayName: "Minh Anh", stars: 0, coins: 630, password: "RỒNG-XANH-3", streak: 0, rank: 2, playerCount: 4, answeredCount: 3, correctCount: 2 };
  const base = { phone: false, me, myPet: "cu", getRemainingMs: () => 120_000, locked: false, loot: null, targets: null, guess: null, hack: null, hacked: null, board: null, onPick: vi.fn(), onAim: vi.fn(), onGuess: vi.fn(), onNext: vi.fn() };
  const words = ["SAO-BĂNG-07", "RỒNG-XANH-3", "BÃO-TỐ-21", "MÃNG-XÀ-9", "SẤM-SÉT-42"];

  it("opens the chosen secret box once, by click or by number key", () => {
    const onPick = vi.fn();
    render(<PlayScreen {...base} step="LOOT" onPick={onPick} />);
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.click(screen.getByRole("button", { name: "Mở ô 3" }));
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith(1);
  });

  it("breaks in only after a password is chosen and confirmed", () => {
    const onGuess = vi.fn();
    render(<PlayScreen {...base} step="HACK_GUESS" guess={{ targetId: "p1", targetName: "Thu Khánh", coins: 400, options: words }} onGuess={onGuess} />);
    const go = screen.getByRole("button", { name: "ĐỘT NHẬP" });
    expect(go).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: /BÃO-TỐ-21/ }));
    expect(onGuess).not.toHaveBeenCalled();
    fireEvent.click(go);
    expect(onGuess).toHaveBeenCalledWith(2);
  });

  it("tells a watched vault from a robbed one, without hiding the game", () => {
    const { rerender } = render(<PlayScreen {...base} step="QUESTION" hacked={{ by: "Thu Khánh", amount: 0, seq: 1 }} />);
    expect(screen.getByRole("alert").textContent).toContain("Thu Khánh đang rình két của bạn");
    rerender(<PlayScreen {...base} step="QUESTION" hacked={{ by: "Thu Khánh", amount: 157, seq: 2 }} />);
    expect(screen.getByRole("alert").textContent).toContain("mất 157 điểm");
  });
});
