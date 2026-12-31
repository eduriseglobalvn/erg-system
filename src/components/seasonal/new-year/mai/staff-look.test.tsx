import { maiArt, maiStudentLook } from "@/themes/erg-seasonal-new-year-mai";
import { maiStaffLook } from "@/themes/erg-seasonal-new-year-mai-staff";
import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { setSeasonPreview, type SeasonPreview } from "@/domain/seasonal/season-preview";

import { useSeasonMoment } from "../shared/use-season-moment";
import StaffBanner from "./staff-banner";

const Banner = ({ phone = false }) => <StaffBanner {...useSeasonMoment("day", phone)} />;
const show = (now: Date, phone?: boolean) => {
  vi.useFakeTimers({ toFake: ["Date"], now });
  return render(<Banner phone={phone} />);
};
const preview = (event: SeasonPreview["event"], date: number) => setSeasonPreview({ event, phase: "day", date, time: null, setTime: () => {} }, (url) => url);

afterEach(() => {
  vi.useRealTimers();
  setSeasonPreview(null, (url) => url);
});

it("carries the day's line, on a phone too", () => {
  show(new Date(2026, 11, 31, 9), true);
  expect(screen.getByText("Ăn quả nhớ kẻ trồng cây.")).toBeTruthy();
});

it("speaks of Tết Đinh Mùi at the lunar new year, never of 2027", () => {
  preview("tet-am", 0);
  show(new Date(2026, 11, 30, 9));
  expect(screen.getByRole("heading").textContent).toBe("Chúc mừng Tết Đinh Mùi");
  expect(screen.getByText("Năm năm xuân như ý, tuổi tuổi ngày bình an.")).toBeTruthy();
  expect(document.body.textContent).not.toContain("2027");
});

// The function sheet is white: the evening's cream inks vanish on it.
it("draws the function sheet in the day's inks at any hour", () => {
  expect(maiStaffLook("evening").tileSx.icon).toEqual(maiStaffLook("day").tileSx.icon);
  expect(JSON.stringify(maiStaffLook("evening").tileSx.icon)).not.toContain(maiArt.wineText);
});

it("repaints only the shell's own main and header", () => {
  expect(JSON.stringify(maiStaffLook("day").pageSx)).not.toContain('"& main, & header"');
});

// Segments on a grey track keep their pressed look, and a disabled control stays grey.
it("recolours only toggles that stand alone, and nothing disabled", () => {
  const rules = Object.keys(maiStaffLook("day").pageSx as object);
  const toggles = rules.filter((rule) => rule.includes("MuiToggleButton"));
  expect(toggles).toHaveLength(2);
  for (const rule of toggles) expect(rule).toContain(":not(.Mui-disabled):not([data-erg-track] *)");
  expect(rules.find((rule) => rule.includes("MuiButton-text.MuiButton-colorPrimary, "))).toContain(":not(.Mui-disabled)");
});

// The phone menu "Tất cả chức năng" (demo B): staff only, both lights, and nothing without a season.
it("dresses the staff phone menu by day and by night", () => {
  for (const [time, sheet, card] of [["day", "#FBF1E4", "#FFFFFF"], ["evening", "#2E1C1B", "#F6E6D6"]] as const) {
    const menu = maiStaffLook(time).menuSx as Record<string, unknown>;
    expect(menu.backgroundColor).toBe(sheet);
    expect(menu["& [data-erg-sheet='card']"]).toMatchObject({ backgroundColor: card });
  }
  expect(maiStudentLook("day")).not.toHaveProperty("menuSx");
});
