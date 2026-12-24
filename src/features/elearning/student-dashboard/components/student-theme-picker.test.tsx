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
    expect(screen.getAllByRole("radio")[0]).toHaveTextContent("Tự động");
    expect(screen.queryByText("Mở lại vào 22/12")).toBeNull();
    expect(screen.queryByRole("radio", { name: /^Sáng(?! ban)/ })).toBeNull();

    fireEvent.click(screen.getByRole("radio", { name: /Đêm Giáng sinh/ }));
    expect(checked()).toEqual([expect.stringContaining("Đêm Giáng sinh")]);
    expect(readNoelLook("hs-1")).toBe("evening");
  });

  it("waits locked under the other looks outside the season, keeping last season's pick unchecked", () => {
    vi.mocked(activeNoelPhase).mockReturnValue(null);
    localStorage.setItem("erg.student-noel-look.hs-1", "evening");
    render(<Harness />);
    expect(screen.getByText("Mở lại vào 22/12")).toBeInTheDocument();
    expect(checked()).toEqual([expect.stringMatching(/^Sáng/)]);

    const tiles = screen.getAllByRole("radio");
    const locked = tiles.slice(-3);
    expect(locked.map((tile) => tile.textContent)).toEqual([expect.stringContaining("Tự động"), expect.stringContaining("Ban ngày"), expect.stringContaining("Đêm Giáng sinh")]);
    locked.forEach((tile) => expect(tile).toBeDisabled());
    tiles.slice(0, -3).forEach((tile) => expect(tile).toBeEnabled());

    fireEvent.click(locked[1]);
    expect(readNoelLook("hs-1")).toBe("evening");
  });

  it("reads an unknown stored value as auto", () => {
    localStorage.setItem("erg.student-noel-look.hs-1", "noon");
    expect(renderHook(() => useStudentTheme("hs-1")).result.current.noelLook).toBe("auto");
  });
});
