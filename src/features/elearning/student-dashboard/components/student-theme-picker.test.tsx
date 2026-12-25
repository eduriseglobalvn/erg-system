import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { StudentThemePicker } from "@/features/elearning/student-dashboard/components/student-theme-picker";
import { activeNoelPhase } from "@/domain/seasonal/noel-season";
import { setSeasonPreview } from "@/domain/seasonal/season-preview";
import { startSeasonPreview } from "@/domain/seasonal/season-preview-url";
import { readNoelLook, useActiveErgScheme, useStudentTheme } from "@/themes/student-theme-store";

vi.mock("@/domain/seasonal/noel-season", async (original) => ({
  ...(await original<typeof import("@/domain/seasonal/noel-season")>()),
  activeNoelPhase: vi.fn(() => "countdown"),
}));

function Harness() {
  return <StudentThemePicker {...useStudentTheme("hs-1")} />;
}

const checked = () => screen.getAllByRole("radio", { checked: true }).map((tile) => tile.textContent);

describe("Noel look picker", () => {
  afterEach(() => {
    setSeasonPreview(null, (url) => url);
    window.history.replaceState(null, "", "/");
    localStorage.clear();
    vi.useRealTimers();
    vi.mocked(activeNoelPhase).mockReturnValue("countdown");
  });

  it.each([
    ["time=morning", "Ban ngày"],
    ["time=night", "Đêm Giáng sinh"],
    ["", "Tự động"],
  ])("in a preview ticks what the URL says (%s), whatever was stored", (time, label) => {
    localStorage.setItem("erg.student-noel-look.hs-1", "evening");
    localStorage.setItem("erg.student-theme.hs-1", "warm");
    window.history.replaceState(null, "", `/?event=noel&${time}`);
    startSeasonPreview(() => true);
    render(<Harness />);
    expect(checked()).toEqual([expect.stringContaining(label)]);
  });

  it("in a preview writes each pick to the URL and stores nothing", () => {
    window.history.replaceState(null, "", "/?event=noel&day=2#x");
    startSeasonPreview(() => true);
    render(<Harness />);
    for (const [label, search] of [["Ban ngày", "?event=noel&day=2&time=day"], ["Đêm Giáng sinh", "?event=noel&day=2&time=evening"], ["Tự động", "?event=noel&day=2"]]) {
      fireEvent.click(screen.getAllByRole("radio", { name: new RegExp(label!) })[0]!);
      expect(window.location.search + window.location.hash).toBe(`${search}#x`);
      expect(checked()).toEqual([expect.stringContaining(label!)]);
    }
    fireEvent.click(screen.getByRole("radio", { name: /Giấy ấm/ }));
    expect(checked()).toEqual([expect.stringContaining("Giấy ấm")]);
    expect(localStorage.length).toBe(0);
  });

  it("repaints a tab asleep from the Noel day to the New Year day", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 25, 12) });
    vi.mocked(activeNoelPhase).mockReturnValue("day");
    const { result } = renderHook(() => (useStudentTheme("hs-1"), useActiveErgScheme()));
    expect(result.current).toBe("noel");

    vi.setSystemTime(new Date(2027, 0, 1, 12));
    vi.mocked(activeNoelPhase).mockReturnValue(null);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current).toBe("new-year");
  });

  it("has one checked tile and keeps the night pick on this device", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
    render(<Harness />);
    expect(checked()).toEqual([expect.stringContaining("Tự động")]);
    expect(screen.getAllByRole("radio")[0]).toHaveTextContent("Tự động");
    expect(screen.queryByText("Mở lại vào 22/12")).toBeNull();
    expect(screen.queryByRole("radio", { name: /^Sáng(?! ban)/ })).toBeNull();

    fireEvent.click(screen.getByRole("radio", { name: /Đêm Giáng sinh/ }));
    expect(checked()).toEqual([expect.stringContaining("Đêm Giáng sinh")]);
    expect(readNoelLook("hs-1")).toBe("evening");
  });

  it("keeps the New Year looks locked at Christmas", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
    render(<Harness />);
    await screen.findByText("Giao diện năm mới");
    expect(screen.getByText("Mở lại vào 29/12")).toBeInTheDocument();
    screen.getAllByRole("radio").slice(-3).forEach((tile) => expect(tile).toBeDisabled());
  });

  it("puts the New Year looks first and locks Noel in New Year", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 2, 9) });
    vi.mocked(activeNoelPhase).mockReturnValue(null);
    render(<Harness />);
    await screen.findByText("Giao diện năm mới");

    const tiles = screen.getAllByRole("radio");
    expect(tiles[0]).toHaveTextContent("Tự động");
    expect(tiles[2]).toHaveTextContent("Buổi tối");
    tiles.slice(0, -3).forEach((tile) => expect(tile).toBeEnabled());
    tiles.slice(-3).forEach((tile) => expect(tile).toBeDisabled());
    expect(screen.getByText("Mở lại vào 22/12")).toBeInTheDocument();
    expect(screen.queryByText("Mở lại vào 29/12")).toBeNull();
    expect(screen.queryByRole("radio", { name: /^Sáng(?! ban)/ })).toBeNull();

    fireEvent.click(tiles[2]);
    expect(checked()).toEqual([expect.stringContaining("Buổi tối")]);
    expect(readNoelLook("hs-1")).toBe("evening");
  });

  it("waits locked under the other looks outside the season, keeping last season's pick unchecked", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
    vi.mocked(activeNoelPhase).mockReturnValue(null);
    localStorage.setItem("erg.student-noel-look.hs-1", "evening");
    render(<Harness />);
    await screen.findByText("Giao diện năm mới");
    expect(checked()).toEqual([expect.stringMatching(/^Sáng/)]);

    // Noel before New Year, after every ordinary look.
    const titles = screen.getAllByText(/^Giao diện (Noel|năm mới)$/).map((title) => title.textContent);
    expect(titles).toEqual(["Giao diện Noel", "Giao diện năm mới"]);
    const tiles = screen.getAllByRole("radio");
    tiles.slice(-6).forEach((tile) => expect(tile).toBeDisabled());
    tiles.slice(0, -6).forEach((tile) => expect(tile).toBeEnabled());

    fireEvent.click(tiles.at(-5)!);
    fireEvent.click(tiles.at(-2)!);
    expect(readNoelLook("hs-1")).toBe("evening");
    expect(checked()).toEqual([expect.stringMatching(/^Sáng/)]);
  });

  it("reads an unknown stored value as auto", () => {
    localStorage.setItem("erg.student-noel-look.hs-1", "noon");
    expect(renderHook(() => useStudentTheme("hs-1")).result.current.noelLook).toBe("auto");
  });
});
