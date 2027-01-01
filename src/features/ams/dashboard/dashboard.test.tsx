import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsDashboard } from "@/test/fixtures/ams-fixtures";

const access = vi.hoisted(() => ({ canSeeCost: true }));
const api = vi.hoisted(() => ({ dashboard: vi.fn() }));

vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => amsAccessStub({ money: access.canSeeCost }) };
});
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));

import { DashboardView } from "./dashboard-view";

beforeEach(() => {
  vi.clearAllMocks();
  access.canSeeCost = true;
  api.dashboard.mockResolvedValue(amsDashboard);
});

describe("DashboardView", () => {
  it("shows KPIs including book value for finance roles", async () => {
    renderWithQuery(<DashboardView />);
    expect(await screen.findByText("Đang quản lý")).toBeTruthy();
    expect(screen.getByText("Giá trị còn lại")).toBeTruthy();
  });

  it("hides book value when canSeeCost is false", async () => {
    access.canSeeCost = false;
    renderWithQuery(<DashboardView />);
    expect(await screen.findByText("Đang quản lý")).toBeTruthy();
    expect(screen.queryByText("Giá trị còn lại")).toBeNull();
  });

  it("retries after an API error", async () => {
    api.dashboard.mockRejectedValueOnce(new Error("boom"));
    renderWithQuery(<DashboardView />);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Đang quản lý")).toBeTruthy();
  });
});
