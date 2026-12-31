import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AllFunctionsSheet } from "./all-functions-sheet";

const season = vi.hoisted(() => ({ current: null as null | object }));
vi.mock("@/components/seasonal/use-staff-season-icons", () => ({ useStaffSeasonIcons: () => season.current }));

describe("AllFunctionsSheet search", () => {
  it("finds a function typed without tone marks (#546)", () => {
    const menuGroups = [{ items: [{ label: "Điểm danh", path: "/diem-danh" }, { label: "Lịch dạy", path: "/lich" }], label: "Lớp học" }];
    render(<AllFunctionsSheet menuGroups={menuGroups as never} onClose={vi.fn()} onNavigate={vi.fn()} open />);
    fireEvent.change(screen.getByLabelText("Tìm chức năng"), { target: { value: "diem danh" } });
    expect(screen.getByText("Điểm danh")).toBeInTheDocument();
    expect(screen.queryByText("Lịch dạy")).not.toBeInTheDocument();
  });
});

// The season's menu colours are a phone thing; with no season, or on a desktop, the dialog stays as it was.
describe("AllFunctionsSheet season", () => {
  const paper = (phone: boolean, on: boolean) => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone, media: query, addEventListener: () => {}, removeEventListener: () => {} }));
    season.current = on ? { menuSx: { backgroundColor: "rgb(1, 2, 3)" }, mobileIcon: () => undefined, tileSx: { badge: {}, icon: {} } } : null;
    const view = render(<AllFunctionsSheet menuGroups={[]} onClose={vi.fn()} onNavigate={vi.fn()} open />);
    const colour = getComputedStyle(document.querySelector(".MuiDialog-paper")!).backgroundColor;
    view.unmount();
    season.current = null;
    vi.unstubAllGlobals();
    return colour;
  };

  it("takes them on a phone in season only", () => {
    expect(paper(true, true)).toBe("rgb(1, 2, 3)");
    expect(paper(true, false)).not.toBe("rgb(1, 2, 3)");
    expect(paper(false, true)).not.toBe("rgb(1, 2, 3)");
  });
});
