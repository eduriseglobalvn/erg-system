import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AdminHomeWorkspace } from "./admin-home-workspace";

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("./use-admin-home-data", () => ({
  useAdminHomeData: () => ({ summary: { schools: [], tasks: [], schoolCount: 3 }, loading: false, detailsLoading: false, failed: false, refetch: vi.fn() }),
}));
vi.mock("@/features/lms/home-activity/home-activity-api", () => ({
  useHomeActivity: () => ({ data: undefined, isPending: false }),
  useHomeActivityRealtime: () => false,
}));
vi.mock("@/components/seasonal/noel-scene", () => ({ NoelScene: () => <p>noel scene</p> }));
vi.mock("@/components/seasonal/noel-kpi-strip", () => ({ NoelKpiStrip: () => <p>noel kpis</p> }));
vi.mock("@/features/seasonal/components/new-year-staff-slot", () => ({ NewYearStaffSlot: () => <p>new year banner</p> }));

afterEach(() => vi.useRealTimers());

const home = (date: Date) => {
  vi.useFakeTimers({ now: date });
  render(<AdminHomeWorkspace tenantId="t" />);
};

it("keeps the normal KPI strip under the New Year banner", () => {
  home(new Date(2026, 11, 30));
  expect(screen.getByText("new year banner")).toBeTruthy();
  expect(screen.getByRole("region", { name: "Số liệu chính" })).toBeTruthy();
  expect(screen.queryByText("noel kpis")).toBeNull();
});

it("still shows the Christmas scene and tags at Christmas", () => {
  home(new Date(2026, 11, 23));
  expect(screen.getByText("noel scene")).toBeTruthy();
  expect(screen.getByText("noel kpis")).toBeTruthy();
  expect(screen.queryByText("new year banner")).toBeNull();
});
