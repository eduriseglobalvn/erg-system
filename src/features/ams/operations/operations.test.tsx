import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsAuditRounds, amsIncidents, amsMinutes, amsMovements } from "@/test/fixtures/ams-fixtures";

const access = vi.hoisted(() => ({ canManage: true }));
const nav = vi.hoisted(() => ({ navigate: vi.fn() }));
const api = vi.hoisted(() => ({
  listMovements: vi.fn(),
  listMinutes: vi.fn(),
  listIncidents: vi.fn(),
  updateIncident: vi.fn(),
  listAuditRounds: vi.fn(),
}));

vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => amsAccessStub({ manage: access.canManage }) };
});
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => nav.navigate }));

import { AuditView } from "./audit-view";
import { MaintenanceView } from "./maintenance-view";
import { MinutesList } from "./minutes-list";
import { MovementList } from "./movement-list";

const LONG = "Trường Trung học cơ sở Nguyễn Thị Minh Khai Liên cấp Quốc tế Song ngữ Anh Việt Thành phố Hồ Chí Minh";

beforeEach(() => {
  vi.clearAllMocks();
  access.canManage = true;
  api.listMovements.mockResolvedValue(amsMovements);
  api.listMinutes.mockResolvedValue(amsMinutes);
  api.listIncidents.mockResolvedValue(amsIncidents);
  api.updateIncident.mockResolvedValue({});
  api.listAuditRounds.mockResolvedValue(amsAuditRounds);
});

describe("MovementList", () => {
  it("filters by kind and links to the handover wizard", async () => {
    renderWithQuery(<MovementList />);
    expect(await screen.findByText("PX-2026-031")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /^Thu hồi/ }));
    expect(screen.queryByText("PX-2026-031")).toBeNull();
    expect(screen.getByText("PX-2026-030")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /^Chờ duyệt/ }));
    expect(screen.getByText("PX-2026-029")).toBeTruthy();
    expect(screen.getByText(/Hiển thị 1 trong 5 phiếu/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Tạo phiếu bàn giao" }));
    expect(nav.navigate).toHaveBeenCalledWith({ to: "/ams/handover/new" });
  });

  it("hides the create button without canManage and truncates long names", async () => {
    access.canManage = false;
    api.listMovements.mockResolvedValue([{ ...amsMovements[0], toLabel: LONG }]);
    renderWithQuery(<MovementList />);
    expect((await screen.findByTitle(LONG)).className).toMatch(/noWrap/);
    expect(screen.queryByRole("button", { name: "Tạo phiếu bàn giao" })).toBeNull();
  });
});

describe("MinutesList", () => {
  it("opens the file in a new tab when present, disabled otherwise", async () => {
    api.listMinutes.mockResolvedValue([{ ...amsMinutes[0], fileUrl: "https://x.test/a.pdf" }, amsMinutes[1]]);
    renderWithQuery(<MinutesList />);
    const link = await screen.findByRole("link", { name: "Mở tệp" });
    expect(link.getAttribute("target")).toBe("_blank");
    expect((screen.getByRole("button", { name: "Chưa có tệp" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("MaintenanceView", () => {
  it("shows the empty state", async () => {
    api.listIncidents.mockResolvedValue([]);
    renderWithQuery(<MaintenanceView />);
    expect(await screen.findByText("Chưa có sự cố nào")).toBeTruthy();
  });

  it("shows the error state and retries", async () => {
    api.listIncidents.mockRejectedValueOnce(new Error("boom"));
    renderWithQuery(<MaintenanceView />);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText(amsIncidents[0].code)).toBeTruthy();
  });

  it("updates an incident from the drawer", async () => {
    renderWithQuery(<MaintenanceView />);
    fireEvent.click(await screen.findByText(amsIncidents[0].code));
    fireEvent.change(await screen.findByLabelText("Người phụ trách"), { target: { value: "Vũ Trọng Nghĩa" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu cập nhật" }));
    await waitFor(() =>
      expect(api.updateIncident).toHaveBeenCalledWith(amsIncidents[0].id, expect.objectContaining({ assigneeName: "Vũ Trọng Nghĩa" })),
    );
  });
});

describe("AuditView", () => {
  it("shows progress and missing/extra counts", async () => {
    renderWithQuery(<AuditView />);
    expect(await screen.findByText("61/84 thiết bị đã quét (73%)")).toBeTruthy();
    expect(screen.getAllByRole("progressbar")).toHaveLength(amsAuditRounds.length);
  });

  it("truncates a long school name", async () => {
    api.listAuditRounds.mockResolvedValue([{ ...amsAuditRounds[0], schoolName: LONG }]);
    renderWithQuery(<AuditView />);
    expect(await screen.findByTitle(LONG)).toBeTruthy();
  });
});
