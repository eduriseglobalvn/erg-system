import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NoelKpiStrip } from "./noel-kpi-strip";

describe("NoelKpiStrip", () => {
  it("shows every value at once under reduced motion and keeps clicks working", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    const onClick = vi.fn();
    render(<NoelKpiStrip items={[
      { label: "Trường liên kết", value: 3, hint: "3 đang vận hành", onClick },
      { label: "Người học", value: 792 },
      { label: "Nhân sự", value: null },
      { label: "Đã xếp môn", value: "95%" },
    ]} />);
    expect(screen.getByText("792")).toBeTruthy();
    expect(screen.getByText("95%")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
    screen.getByRole("button", { name: /Trường liên kết/ }).click();
    expect(onClick).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
