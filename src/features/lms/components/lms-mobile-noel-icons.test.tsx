import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ErgMobileDock } from "@/components/portal/erg-mobile-dock";
import { ErgSheetTileGroup } from "@/components/portal/erg-mobile-sheet-parts";
import { activeNoelPhase } from "@/domain/seasonal/noel-season";
import { lmsMobileMoreItems, visibleLmsDockItems } from "./lms-teacher-shell-config";

vi.mock("@/domain/seasonal/noel-season", async (original) => ({ ...(await original<object>()), activeNoelPhase: vi.fn() }));

describe("teacher phone icons", () => {
  afterEach(() => window.history.pushState({}, "", "/"));

  it.each([["countdown", true], [null, false]] as const)("phase %s: Christmas icons %s", (phase, on) => {
    vi.mocked(activeNoelPhase).mockReturnValue(phase);
    window.history.pushState({}, "", "/teacher");
    const items = visibleLmsDockItems(() => true);
    render(
      <>
        <ErgMobileDock activeId="home" ariaLabel="dock" hideAt="xl" items={items} onNavigate={() => undefined} />
        <ErgSheetTileGroup items={lmsMobileMoreItems} label="Giảng dạy" onNavigate={() => undefined} />
      </>,
    );
    // Every tile and every dock tab but the account one.
    expect(document.querySelectorAll(".noel-icon")).toHaveLength(on ? lmsMobileMoreItems.length + items.length - 1 : 0);
    expect(screen.getByRole("button", { name: "Lịch" }).querySelector(on ? ".noel-icon" : '[data-testid="CalendarMonthRoundedIcon"]')).toBeTruthy();
  });
});
