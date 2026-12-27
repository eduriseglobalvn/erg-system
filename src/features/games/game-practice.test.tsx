import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PracticeContext } from "@/features/games/game-seat";
import type { GameType, RoomSummary } from "@/features/games/game-types";
import { HackRoomView } from "@/features/games/hack/hack-room";
import { initialRoomViewState, type RoomViewState } from "@/features/games/room-state";
import { SwingLobby } from "@/features/games/swing/student/swing-screens";
import { GAME_TYPES, gameName } from "@/features/games/teacher/game-catalog";
import { GamesView } from "@/features/games/teacher/games-page";
import { TownLobby } from "@/features/games/town/student/town-screens";
import { GameExit } from "@/features/games/ui/game-exit";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

const at = (patch: Partial<RoomViewState>): RoomViewState => ({ ...initialRoomViewState, connection: "open", ...patch });
const START = "Bắt đầu chơi thử";

describe("a teacher's trial match", () => {
  beforeEach(() => navigate.mockClear());

  it("is offered on the card of every game", () => {
    const onPractice = vi.fn<(game: GameType) => void>();
    render(<GamesView rooms={[]} loading={false} onNew={vi.fn()} onPractice={onPractice} onEnter={vi.fn()} onReplay={vi.fn()} />);
    for (const type of GAME_TYPES) fireEvent.click(screen.getByRole("button", { name: `Chơi thử ${gameName(type)}` }));
    expect(onPractice.mock.calls.map(([game]) => game)).toEqual(GAME_TYPES);
  });

  it.each([["the shared waiting room", SwingLobby], ["the one of Phố Tri Thức", TownLobby]])("is started by the player in %s, and only there", (_, Lobby) => {
    const onStart = vi.fn();
    const { rerender } = render(<Lobby state={at({ phase: "LOBBY" })} room={undefined} onLeave={vi.fn()} onStart={onStart} />);
    fireEvent.click(screen.getByRole("button", { name: START }));
    expect(onStart).toHaveBeenCalledOnce();
    rerender(<Lobby state={at({ phase: "LOBBY" })} room={undefined} onLeave={vi.fn()} />);
    expect(screen.queryByRole("button", { name: START })).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("Chờ thầy cô bấm bắt đầu");
  });

  it("starts and leaves ERG Hack as the teacher, but not as a student", () => {
    const send = vi.fn(() => true);
    const room = { id: "r", gameType: "HACK", code: "", className: "Chơi thử", quizTitle: "Câu hỏi mẫu" } as RoomSummary;
    const view = <HackRoomView state={at({ phase: "LOBBY", screen: "LOBBY" })} room={room} send={send} retryNow={vi.fn()} />;
    const { unmount } = render(<PracticeContext value>{view}</PracticeContext>);
    fireEvent.click(screen.getByRole("button", { name: START }));
    expect(send).toHaveBeenCalledWith({ type: "host.start", data: {} });
    fireEvent.click(screen.getByRole("button", { name: "Thoát" }));
    expect(navigate).toHaveBeenCalledWith({ href: "/teacher/games" });
    unmount();
    render(view);
    expect(screen.queryByRole("button", { name: START })).toBeNull();
  });

  it("says on the way out that nothing is kept", () => {
    render(<PracticeContext value><GameExit state={at({ phase: "RUNNING" })} onLeave={vi.fn()} /></PracticeContext>);
    fireEvent.click(screen.getByRole("button", { name: "Thoát trò chơi" }));
    expect(screen.getByText(/không lưu điểm/)).toBeTruthy();
  });
});
