import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TodayDashboard } from "../api/timekeeping-types";
import { AdminTodayPage } from "./admin-today-page";

const h = vi.hoisted(() => ({ companySettings: vi.fn(), admin: { today: vi.fn(), remind: vi.fn() }, school: { rows: vi.fn() }, search: {} as Record<string, string> }));
const viewer = vi.hoisted(() => ({ readOnly: false }));
vi.mock("@/platform/auth/access/my-access", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/platform/auth/access/my-access")>();
  const { moneyReaderAccess: answer } = await import("@/test/fixtures/my-access-fixtures");
  return { ...real, useMyAccess: () => real.createMyAccessView(viewer.readOnly ? answer : null, {}) };
});
vi.mock("../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: h.admin }));
vi.mock("../api/school-punch-api", () => ({ schoolPunchApi: h.school }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({ ...(await importOriginal<object>()), useNavigate: () => vi.fn(), useSearch: () => h.search }));
vi.mock("../api/timekeeping-admin-query", async (importOriginal) => ({ ...(await importOriginal<object>()), useTimekeepingSchools: () => ({ data: [] }) }));
vi.mock("../api/timekeeping-config-query", () => ({ useCompanySettings: (enabled: boolean) => { h.companySettings(enabled); return { data: undefined }; } }));

const DATA: TodayDashboard = {
  actionItems: [{ kind: "NOT_PUNCHED_PERIOD_SOON", targetId: "u2", userId: "u2", userName: "Trần C", label: "Sắp vào tiết" }],
  reminders: [{ userId: "u2", name: "Trần C", at: new Date().toISOString(), remindedBy: "Admin A" }],
};

function renderPage(data: TodayDashboard = DATA) {
  h.admin.today.mockResolvedValueOnce(data);
  if (!h.school.rows.getMockImplementation()) h.school.rows.mockResolvedValue({ rows: [] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = () => <QueryClientProvider client={client}><AdminTodayPage /></QueryClientProvider>;
  const view = render(tree());
  return () => view.rerender(tree());
}

afterEach(() => {
  vi.resetAllMocks();
  h.search = {};
  viewer.readOnly = false;
});

it.each([[true, false], [false, true]])("viewer who cannot configure: %s → company settings asked for: %s", async (readOnly, asked) => {
  viewer.readOnly = readOnly;
  renderPage();
  expect(await screen.findByText("Cần xử lý ngay")).toBeInTheDocument();
  expect(h.companySettings).toHaveBeenLastCalledWith(asked);
});

describe("AdminTodayPage extra punch at school", () => {
  it("shows the tracking card", async () => {
    h.school.rows.mockResolvedValue({ rows: [{ userId: "x", name: "Người Tại Trường", inState: "PENDING", outState: "NOT_OPEN" }] });
    renderPage();
    expect(await screen.findByText("Người Tại Trường")).toBeInTheDocument();
  });
});

describe("AdminTodayPage reminders", () => {
  it("shows today's history and tells the action items who was reminded", async () => {
    renderPage();
    expect(await screen.findByRole("heading", { name: "Đã nhắc hôm nay (1 người)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nhắc lại Trần C" })).toBeInTheDocument();
  });

  it("gives no button in the action items to someone who cannot be reminded", async () => {
    renderPage({ ...DATA, people: [{ userId: "u2", name: "Trần C", status: "NOT_PUNCHED", canRemind: false }] });
    const heading = await screen.findByText("Cần xử lý ngay");
    const card = within(heading.parentElement as HTMLElement);
    expect(card.getByText("Trần C:")).toBeInTheDocument();
    expect(card.queryByRole("button", { name: /^Nhắc/ })).not.toBeInTheDocument();
  });

  it("has neither the history nor a button on a past day", async () => {
    h.search = { date: "2026-11-06" };
    renderPage();
    expect(await screen.findByText("Cần xử lý ngay")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Đã nhắc hôm nay/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Nhắc/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Đã nhắc/)).not.toBeInTheDocument();
  });

  it("does not keep the previous school's answer on screen or in the export while the next one loads", async () => {
    const again = renderPage();
    expect(await screen.findByRole("button", { name: "Nhắc lại Trần C" })).toBeInTheDocument();
    h.admin.today.mockReturnValue(new Promise(() => undefined));
    h.search = { schoolId: "s2" };
    again();
    expect(screen.queryByRole("button", { name: /^Nhắc/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Cần xử lý ngay")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Xuất Excel" })).toBeDisabled();
  });
});
