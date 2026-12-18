import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { HackThemeProvider } from "@/features/games/hack/hack-theme";
import { JoinScreen } from "@/features/games/hack/screens/join-screen";

describe("JoinScreen", () => {
  it("offers the room the teacher has open, without a code", () => {
    const onEnter = vi.fn();
    render(<HackThemeProvider><JoinScreen phone={false} openRoom={{ label: "Leo núi · Công dân số", onEnter }} onSubmit={vi.fn()} /></HackThemeProvider>);
    expect(screen.getByText("Leo núi · Công dân số")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /VÀO CHƠI NGAY/ }));
    expect(onEnter).toHaveBeenCalledOnce();
  });

  it("says so while no room is open and keeps the code field", () => {
    render(<HackThemeProvider><JoinScreen phone={false} openRoom={null} onSubmit={vi.fn()} /></HackThemeProvider>);
    expect(screen.getByText(/Chưa có phòng nào đang mở/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /VÀO CHƠI NGAY/ })).toBeNull();
    expect(screen.getByLabelText("Mã phòng (4 số)")).toBeTruthy();
  });
});
