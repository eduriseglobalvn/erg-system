import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GameJoin } from "@/features/games/ui/game-join";

describe("GameJoin", () => {
  it("offers the room the teacher has open, without a code", () => {
    const onEnter = vi.fn();
    render(<GameJoin homeHref="/student" openRoom={{ game: "Leo núi", quizTitle: "Công dân số", onEnter }} onSubmit={vi.fn()} />);
    expect(screen.getByText("Leo núi")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Vào chơi ngay" }));
    expect(onEnter).toHaveBeenCalledOnce();
  });

  it("says so while no room is open and still takes a 4-digit code", () => {
    const onSubmit = vi.fn();
    render(<GameJoin homeHref="/student" openRoom={null} error="Sai mã hoặc phòng đã đóng." onSubmit={onSubmit} />);
    expect(screen.getByText(/Chưa có phòng nào đang mở/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Vào chơi ngay" })).toBeNull();
    expect(screen.getByText("Sai mã hoặc phòng đã đóng.")).toBeTruthy();
    const field = screen.getByLabelText("Mã phòng (4 số)");
    fireEvent.change(field, { target: { value: "74a17x" } });
    fireEvent.click(screen.getByRole("button", { name: "Vào phòng" }));
    expect(onSubmit).toHaveBeenCalledWith("7417");
  });
});
