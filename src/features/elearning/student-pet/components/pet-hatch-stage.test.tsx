import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PetHatchStage } from "./pet-hatch-stage";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("opens the egg on the third tap with the typed name, then shows the PET the server drew", () => {
  const onOpen = vi.fn();
  const stage = (pet: { species: string; name: string; stage: number } | null) => <PetHatchStage egg="lua_A" saving={false} pet={pet} onOpen={onOpen} onClose={vi.fn()} />;
  const { rerender } = render(stage(null));
  fireEvent.change(screen.getByLabelText("Đặt tên cho thú (không bắt buộc)"), { target: { value: " Bông " } });
  for (let tap = 0; tap < 3; tap++) {
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Chạm vào trứng/ }));
    act(() => { vi.advanceTimersByTime(500); });
  }
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("Bông");

  rerender(stage({ species: "sutu", name: "Bông", stage: 1 }));
  expect(screen.getByRole("heading", { name: "Sư tử" })).toBeInTheDocument();
  expect(screen.getByText("Sử thi")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Nhận thú" })).toBeInTheDocument();
});
