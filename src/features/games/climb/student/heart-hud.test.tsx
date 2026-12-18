import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HeartHud } from "@/features/games/climb/student/heart-hud";

describe("HeartHud", () => {
  it("shows the hearts and says nothing while no heart is touched", () => {
    const { container } = render(<HeartHud hearts={2} shield={false} note={null} />);
    expect(screen.getByRole("img", { name: "Còn 2 trên 3 tim" })).toBeTruthy();
    expect(container.querySelectorAll("img")).toHaveLength(3);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("says +1 and marks the heart that was just filled when a heart is taken", () => {
    const { container } = render(<HeartHud hearts={2} shield={false} note={{ taken: true, no: 1 }} />);
    expect(screen.getByRole("status").textContent).toBe("+1 tim");
    const hearts = [...container.querySelectorAll("img")];
    expect(hearts.map((heart) => heart.hasAttribute("data-filled"))).toEqual([false, true, false]);
  });

  it("says the hearts are full, and marks none, when a heart is touched with three hearts", () => {
    const { container } = render(<HeartHud hearts={3} shield note={{ taken: false, no: 2 }} />);
    expect(screen.getByRole("status").textContent).toBe("Đủ 3 tim");
    expect(container.querySelector("[data-filled]")).toBeNull();
    expect(screen.getByRole("img", { name: "Còn 3 trên 3 tim, có khiên" })).toBeTruthy();
  });
});
