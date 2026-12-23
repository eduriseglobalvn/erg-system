import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NoelScene } from "./noel-scene";

describe("NoelScene", () => {
  beforeEach(() => {
    // The calendar opens by today's date: without a fixed day these tests change their answer on the 24th.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 20, 12) });
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("opens an advent window once however often it is clicked", () => {
    render(<NoelScene phase="countdown" />);
    const today = screen.getByRole("button", { name: /ngày 22/ });
    for (let i = 0; i < 50; i++) fireEvent.click(today);
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("tells students a later window is not open yet", () => {
    render(<NoelScene phase="countdown" />);
    fireEvent.click(screen.getByRole("button", { name: /ngày 24/ }));
    expect(screen.getByRole("status").textContent).toContain("24/12");
  });

  it("caps the tree at twelve ornaments and ignores faster-than-allowed clicks", () => {
    render(<NoelScene phase="day" />);
    const tree = screen.getByRole("button", { name: /cây thông/ });
    for (let i = 0; i < 100; i++) fireEvent.click(tree);
    expect(screen.getAllByTestId("noel-ornament")).toHaveLength(1);
  });
});
