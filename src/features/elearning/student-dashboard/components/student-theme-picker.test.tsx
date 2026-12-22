import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { StudentThemePicker } from "@/features/elearning/student-dashboard/components/student-theme-picker";
import { activeNoelPhase } from "@/domain/seasonal/noel-season";
import { readNoelLook, useStudentTheme } from "@/themes/student-theme-store";

vi.mock("@/domain/seasonal/noel-season", async (original) => ({
  ...(await original<typeof import("@/domain/seasonal/noel-season")>()),
  activeNoelPhase: vi.fn(() => "countdown"),
}));

function Harness() {
  return <StudentThemePicker {...useStudentTheme("hs-1")} />;
}

const checked = () => screen.getAllByRole("radio", { checked: true }).map((tile) => tile.textContent);

describe("Noel look picker", () => {
  afterEach(() => localStorage.clear());

  it("has one checked tile and keeps the night pick on this device", () => {
    render(<Harness />);
    expect(checked()).toEqual([expect.stringContaining("Tự động")]);
    expect(screen.queryByRole("radio", { name: /^Sáng(?! ban)/ })).toBeNull();

    fireEvent.click(screen.getByRole("radio", { name: /Đêm Giáng sinh/ }));
    expect(checked()).toEqual([expect.stringContaining("Đêm Giáng sinh")]);
    expect(readNoelLook("hs-1")).toBe("evening");
  });

  it("is absent outside the season", () => {
    vi.mocked(activeNoelPhase).mockReturnValue(null);
    render(<Harness />);
    expect(screen.queryByText("Giao diện Noel")).toBeNull();
    expect(checked()).toEqual([expect.stringMatching(/^Sáng/)]);
  });

  it("reads an unknown stored value as auto", () => {
    localStorage.setItem("erg.student-noel-look.hs-1", "noon");
    expect(renderHook(() => useStudentTheme("hs-1")).result.current.noelLook).toBe("auto");
  });
});
