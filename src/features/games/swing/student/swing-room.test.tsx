import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { initialRoomViewState, type RoomViewState } from "@/features/games/room-state";
import SwingRoom from "@/features/games/swing/student/swing-room";

const navigate = vi.fn();
const retryNow = vi.fn();
let state: RoomViewState = initialRoomViewState;

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/features/games/use-game-socket", () => ({ useGameSocket: () => ({ state, send: () => true, retryNow }) }));
// The cliff needs WebGL; the room around it does not.
vi.mock("@/features/games/swing/student/swing-match", () => ({ SwingMatch: () => <div data-testid="cliff" /> }));

const me = { playerId: "p1", displayName: "An", stars: 0, coins: 0, streak: 0, rank: 1, playerCount: 2, answeredCount: 0, correctCount: 0 };
const toGames = { href: "/student/games" };

describe("SwingRoom", () => {
  beforeEach(() => {
    navigate.mockClear();
    retryNow.mockClear();
  });

  it("asks before a student leaves the cliff in the middle of a round", () => {
    state = { ...initialRoomViewState, connection: "open", phase: "RUNNING", me };
    render(<SwingRoom roomId="r1" room={undefined} />);
    expect(screen.getByTestId("cliff")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Thoát trò chơi" }));
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Thoát" }));
    expect(navigate).toHaveBeenCalledWith(toGames);
  });

  it("lets a student out at once while the room is still opening", () => {
    state = { ...initialRoomViewState, connection: "connecting" };
    render(<SwingRoom roomId="r1" room={undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Thoát trò chơi" }));
    expect(navigate).toHaveBeenCalledWith(toGames);
  });

  it("offers the games page beside the retry when the room refuses the student", () => {
    state = { ...initialRoomViewState, connection: "failed", error: { code: "ROOM_CLOSED", message: "The room is closed" } };
    render(<SwingRoom roomId="r1" room={undefined} />);
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Về trang trò chơi" }));
    expect(navigate).toHaveBeenCalledWith(toGames);
    expect(retryNow).not.toHaveBeenCalled();
  });
});
