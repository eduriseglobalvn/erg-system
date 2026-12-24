import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { initialRoomViewState, type RoomViewState } from "@/features/games/room-state";
import { GameExit } from "@/features/games/ui/game-exit";
import { GameNotice } from "@/features/games/ui/game-screens";

const at = (patch: Partial<RoomViewState>): RoomViewState => ({ ...initialRoomViewState, connection: "open", ...patch });

describe("GameExit", () => {
  it.each(["COUNTDOWN", "RUNNING", "PAUSED"] as const)("asks before leaving a round that is on (%s)", (phase) => {
    const onLeave = vi.fn();
    render(<GameExit state={at({ phase })} onLeave={onLeave} />);
    fireEvent.click(screen.getByRole("button", { name: "Thoát trò chơi" }));
    expect(onLeave).not.toHaveBeenCalled();
    expect(screen.getByText("Thoát trò chơi?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Thoát" }));
    expect(onLeave).toHaveBeenCalledOnce();
  });

  it("stays in the round when the student changes their mind", () => {
    const onLeave = vi.fn();
    render(<GameExit state={at({ phase: "RUNNING" })} onLeave={onLeave} />);
    fireEvent.click(screen.getByRole("button", { name: "Thoát trò chơi" }));
    fireEvent.click(screen.getByRole("button", { name: "Ở lại chơi" }));
    expect(onLeave).not.toHaveBeenCalled();
  });

  it.each([null, "ENDING"] as const)("leaves at once outside a round (%s)", (phase) => {
    const onLeave = vi.fn();
    render(<GameExit state={at({ phase })} onLeave={onLeave} />);
    fireEvent.click(screen.getByRole("button", { name: "Thoát trò chơi" }));
    expect(onLeave).toHaveBeenCalledOnce();
  });

  it("steps aside on the screens that have their own way out", () => {
    const ended = { final: [] };
    for (const state of [at({ phase: "LOBBY" }), at({ phase: "CANCELLED" }), at({ phase: "ENDED", ended }), at({ phase: "RUNNING", connection: "reconnecting" }), at({ connection: "failed" })]) {
      const { unmount } = render(<GameExit state={state} onLeave={vi.fn()} />);
      expect(screen.queryByRole("button", { name: "Thoát trò chơi" })).toBeNull();
      unmount();
    }
  });
});

describe("GameNotice", () => {
  const look = { name: "Leo núi", logo: "/logo.webp", backdrop: "none", rules: [] };

  it("puts the way back to the games page beside the retry", () => {
    const retry = vi.fn();
    const leave = vi.fn();
    render(<GameNotice look={look} backdrop={false} title="Phòng đã đóng" text="Xin mã phòng mới nhé." action={{ label: "Thử lại", onClick: retry }} secondaryAction={{ label: "Về trang trò chơi", onClick: leave }} />);
    fireEvent.click(screen.getByRole("button", { name: "Về trang trò chơi" }));
    expect(leave).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
  });

  it("keeps a notice without buttons as it was", () => {
    render(<GameNotice look={look} backdrop title="Hết giờ!" text="Đang chốt kết quả…" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
