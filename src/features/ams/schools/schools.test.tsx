import type { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AmsContract, AmsRoom, AmsSchool } from "@/features/ams/api/ams-types";

const access = vi.hoisted(() => ({ canSeeCost: true }));
const nav = vi.hoisted(() => ({ navigate: vi.fn(), params: {} as Record<string, string> }));
const api = vi.hoisted(() => ({
  listSchools: vi.fn(),
  getSchool: vi.fn(),
  listRooms: vi.fn(),
  getRoom: vi.fn(),
  listContracts: vi.fn(),
  listIncidents: vi.fn(),
  listMovements: vi.fn(),
  listAssets: vi.fn(),
  createMovement: vi.fn(),
  changeMovementStatus: vi.fn(),
}));

vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => amsAccessStub({ money: access.canSeeCost }) };
});
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => nav.navigate,
  useParams: () => nav.params,
}));

import { ContractList } from "./contract-list";
import { HandoverWizard } from "./handover-wizard";
import { LabMap } from "./lab-map";
import { SchoolDetail } from "./school-detail";
import { SchoolList } from "./school-list";

const LONG = "Trường Trung học cơ sở Nguyễn Thị Minh Khai Liên cấp Quốc tế Song ngữ Anh Việt Thành phố Hồ Chí Minh";
const school: AmsSchool = { id: "s1", name: LONG, address: "139 Nguyễn Du", roomCount: 2, assetCount: 92, bookValue: 710000000, contractCount: 1, openIncidents: 4, onboardState: "reconciled", cost: 1100000000, monthlyFee: 6500000 };
const room: AmsRoom = {
  id: "r1", schoolId: "s1", name: "Phòng máy 1", seatCount: 4, rows: 1, cols: 4,
  seats: [
    { seatNo: 1, assetIds: ["a1"], state: "ok" },
    { seatNo: 2, assetIds: ["a2"], state: "warn" },
    { seatNo: 3, assetIds: ["a3"], state: "error" },
    { seatNo: 4, assetIds: [], state: "empty" },
  ],
};
const contract: AmsContract = { id: "c1", code: "HĐT-2026-03", kind: "rental", schoolId: "s1", schoolName: LONG, startDate: "2026-02-01", endDate: "2027-01-31", assetCount: 42, monthlyFee: 6500000, status: "active", documentUrl: null, documentName: null, assetCost: 504000000, assetBookValue: 410000000 };
const asset = { id: "a1", code: "ERG-PC-0001", model: "Dell 7010", serial: "SN1", status: "in_stock" };

function renderUi(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  access.canSeeCost = true;
  nav.params = { schoolId: "s1", roomId: "r1" };
  api.listSchools.mockResolvedValue([school]);
  api.getSchool.mockResolvedValue(school);
  api.listRooms.mockResolvedValue([room]);
  api.getRoom.mockResolvedValue(room);
  api.listContracts.mockResolvedValue([contract]);
  api.listIncidents.mockResolvedValue([]);
  api.listMovements.mockResolvedValue([]);
  api.listAssets.mockResolvedValue({ items: [asset], total: 1, page: 1, size: 200 });
  api.createMovement.mockResolvedValue({});
  api.changeMovementStatus.mockResolvedValue({});
});

describe("SchoolList", () => {
  it("shows heading, truncated long name with title, and no create form", async () => {
    renderUi(<SchoolList />);
    expect(await screen.findByRole("heading", { name: "Trường & phòng máy" })).toBeTruthy();
    const name = await screen.findByTitle(LONG);
    expect(name.className).toMatch(/noWrap/);
    expect(screen.queryByText(/Thêm trường/)).toBeNull();
  });

  it("shows the error state and retries", async () => {
    api.listSchools.mockRejectedValueOnce(new Error("boom"));
    renderUi(<SchoolList />);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByTitle(LONG)).toBeTruthy();
    expect(api.listSchools).toHaveBeenCalledTimes(2);
  });

  it("shows the empty state", async () => {
    api.listSchools.mockResolvedValue([]);
    renderUi(<SchoolList />);
    expect(await screen.findByText("Chưa có trường nào có thiết bị")).toBeTruthy();
  });

  it("hides money without cost access", async () => {
    access.canSeeCost = false;
    renderUi(<SchoolList />);
    await screen.findByTitle(LONG);
    expect(screen.queryByText(/Giá trị còn lại/)).toBeNull();
  });
});

describe("SchoolDetail", () => {
  it("shows the school, its room and navigates to the lab map", async () => {
    renderUi(<SchoolDetail />);
    expect(await screen.findByText("Lấy từ LMS, chỉ đọc")).toBeTruthy();
    fireEvent.click(await screen.findByText("Phòng máy 1"));
    expect(nav.navigate).toHaveBeenCalledWith({ to: "/ams/schools/$schoolId/rooms/$roomId", params: { schoolId: "s1", roomId: "r1" } });
  });
});

describe("LabMap", () => {
  it("renders a seat grid and opens the seat panel", async () => {
    api.listAssets.mockResolvedValue({ items: [{ ...asset, status: "deployed" }], total: 1, page: 1, size: 500 });
    renderUi(<LabMap />);
    fireEvent.click(await screen.findByRole("button", { name: "Máy 1: Tốt" }));
    expect(await screen.findByText("Dell 7010")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Máy \d: / })).toHaveLength(4);
  });
});

describe("ContractList", () => {
  it("shows rental fee with cost access and hides the column without it", async () => {
    const { unmount } = renderUi(<ContractList />);
    expect(await screen.findByText("6.500.000đ/tháng")).toBeTruthy();
    expect(screen.getByTitle(LONG)).toBeTruthy();
    unmount();
    access.canSeeCost = false;
    renderUi(<ContractList />);
    await screen.findByText("HĐT-2026-03");
    expect(screen.queryByText("Giá trị")).toBeNull();
  });
});

describe("HandoverWizard", () => {
  it("walks steps 1-4 and submits a handover movement", async () => {
    renderUi(<HandoverWizard />);
    expect(screen.getByText("Trường, hợp đồng")).toBeTruthy();
    const next = () => screen.getByRole("button", { name: /Tiếp tục|Gửi quản lý duyệt/ });
    expect((next() as HTMLButtonElement).disabled).toBe(true);
    const pick = async (label: string, option: string | RegExp) => {
      fireEvent.mouseDown(screen.getByLabelText(label));
      fireEvent.click(await screen.findByRole("option", { name: option }));
    };
    await pick("Trường", LONG);
    await pick("Hợp đồng", /HĐT-2026-03/);
    fireEvent.click(next());
    fireEvent.click(await screen.findByRole("checkbox"));
    fireEvent.click(next());
    await pick("Phòng", /Phòng máy 1/);
    fireEvent.click(next());
    fireEvent.click(screen.getByRole("button", { name: "Gửi quản lý duyệt" }));
    await waitFor(() => expect(api.createMovement).toHaveBeenCalled());
    expect(api.createMovement.mock.calls[0][0]).toMatchObject({ kind: "handover", schoolId: "s1", assetIds: ["a1"] });
    await waitFor(() => expect(api.changeMovementStatus).toHaveBeenCalledWith(undefined, "pending_approval"));
    expect(await screen.findByText("Đã gửi duyệt, chờ thực hiện")).toBeTruthy();
  });
});
