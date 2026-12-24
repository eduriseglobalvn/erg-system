import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PlayerErrorView, PlayerLoadingView } from "@/components/quiz/player-shell-runtime/player-load-views";

describe("player load views", () => {
  it("gives a way back beside the retry when the quiz fails to load", () => {
    const onBack = vi.fn();
    const onRetry = vi.fn();
    render(<PlayerErrorView message="Không thể mở bài làm." onRetry={onRetry} onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(onBack).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("gives a way back while the quiz is still loading", () => {
    const onBack = vi.fn();
    render(<PlayerLoadingView onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("shows no back button where the player has nowhere to go back to", () => {
    render(<PlayerErrorView message="Không thể mở bài làm." onRetry={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Quay lại" })).toBeNull();
  });
});
