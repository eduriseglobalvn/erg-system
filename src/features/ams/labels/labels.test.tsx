import type { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const access = vi.hoisted(() => ({ canSeeCost: true }));
const nav = vi.hoisted(() => ({ navigate: vi.fn(), params: {} as Record<string, string> }));
const api = vi.hoisted(() => ({
  listPrintJobs: vi.fn(),
  getPrintJob: vi.fn(),
  listAssets: vi.fn(),
  getCaptureSession: vi.fn(),
  listSchools: vi.fn(),
  listRooms: vi.fn(),
  listCategories: vi.fn(),
  onboardAssets: vi.fn(),
  createBlankLabels: vi.fn(),
}));

const qr = vi.hoisted(() => ({ values: [] as string[] }));
vi.mock("@/features/ams/labels/ams-qr-code", () => ({
  AmsQrCode: ({ value }: { value: string }) => {
    qr.values.push(value);
    return <svg />;
  },
}));
vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => amsAccessStub({ money: access.canSeeCost }) };
});
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => nav.navigate, useParams: () => nav.params }));

import { CaptureView } from "./capture-view";
import { OnboardView } from "./onboard-view";
import { PrintJobView } from "./print-job-view";
import { QrLabelsView } from "./qr-labels-view";

const job = { id: "pj-1", code: "IT-2026-014", title: "In 82 tem cho đợt BG-2026-011", labelCount: 82, printedAt: "2026-11-29T16:20:00+07:00", pairedCount: 61, damagedCount: 2, order: "seat" };
const asset = (n: number) => ({ id: `a${n}`, code: `ERG-PC-000${n}`, model: "Dell OptiPlex 7010", serial: `SN${n}`, qrToken: `tok${n}`, schoolName: "TH Võ Thị Sáu", roomName: "Phòng máy 1", seatNo: n, labelState: "none", status: "in_stock" });
const session = {
  id: "cap", code: "TP-PM1-7K4Q", schoolName: "THCS Trần Phú", roomName: "Phòng máy 1", expiresAt: "2026-12-01T08:00:00+07:00",
  rows: [
    { hostName: "PM1-01", serial: "4CE3251K7B", boardUuid: "u1", model: "HP ProDesk", assetCode: "ERG-PC-0301", seatNo: 1, result: "match" },
    { hostName: "PM1-22", serial: "4CE3251K9D", boardUuid: "u2", model: "HP ProDesk", assetCode: null, seatNo: 22, result: "mismatch" },
    { hostName: null, serial: null, boardUuid: null, model: null, assetCode: "ERG-PC-0340", seatNo: 40, result: "pending" },
  ],
};

function renderUi(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  access.canSeeCost = true;
  nav.params = { jobId: "pj-1", sessionId: "cap" };
  api.listPrintJobs.mockResolvedValue([job]);
  api.getPrintJob.mockResolvedValue(job);
  api.listAssets.mockResolvedValue({ items: [asset(2), asset(1)], total: 2, page: 1, size: 200 });
  api.getCaptureSession.mockResolvedValue(session);
  api.listSchools.mockResolvedValue([{ id: "s1", name: "THCS Trần Phú" }]);
  api.listRooms.mockResolvedValue([]);
  api.listCategories.mockResolvedValue([{ id: "cat-pc", code: "PC", name: "Máy tính để bàn", depreciationMonths: 36 }]);
  api.onboardAssets.mockResolvedValue(undefined);
  api.createBlankLabels.mockImplementation(async (n: number) => ({ batchCode: "NHAN-2026-001", tokens: Array.from({ length: n }, (_, i) => `blank-${i}`) }));
});

describe("QrLabelsView", () => {
  it("lists assets, selects them and navigates to a past print job", async () => {
    renderUi(<QrLabelsView />);
    expect(await screen.findByRole("heading", { name: "Tem QR" })).toBeTruthy();
    fireEvent.click(await screen.findByRole("checkbox", { name: "Chọn ERG-PC-0001" }));
    expect(screen.getByRole("button", { name: "In 1 tem đã chọn" })).toBeTruthy();
    fireEvent.click(await screen.findByText("IT-2026-014"));
    expect(nav.navigate).toHaveBeenCalledWith({ to: "/ams/labels/$jobId", params: { jobId: "pj-1" } });
  });

  it("shows an empty state when there are no print jobs", async () => {
    api.listPrintJobs.mockResolvedValue([]);
    renderUi(<QrLabelsView />);
    expect(await screen.findByText("Chưa có lượt in nào")).toBeTruthy();
  });
});

describe("blank labels", () => {
  it("prints requested number of blank labels", async () => {
    const { container } = renderUi(<QrLabelsView />);
    fireEvent.click(await screen.findByRole("button", { name: "In tem trắng" }));
    expect((await screen.findByLabelText("Số tem") as HTMLInputElement).value).toBe("24");
    fireEvent.click(screen.getByRole("button", { name: "Tạo tem" }));
    await waitFor(() => expect(api.createBlankLabels).toHaveBeenCalledWith(24));
    expect(await screen.findAllByText("NHAN-2026-001")).toHaveLength(24);
    expect(container.querySelectorAll(".ams-print-area svg")).toHaveLength(24);
  });

  it("blocks counts outside 1-500", async () => {
    renderUi(<QrLabelsView />);
    fireEvent.click(await screen.findByRole("button", { name: "In tem trắng" }));
    fireEvent.change(await screen.findByLabelText("Số tem"), { target: { value: "501" } });
    expect((screen.getByRole("button", { name: "Tạo tem" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("asset labels", () => {
  it("encode the scan url", async () => {
    const { container } = renderUi(<QrLabelsView />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Chọn ERG-PC-0001" }));
    await waitFor(() => expect(container.querySelector(".ams-print-area svg")).toBeTruthy());
    expect(qr.values).toContain("https://ams.erg.edu.vn/t/tok1");
  });
});

describe("PrintJobView", () => {
  it("shows the job, a separator row and progress", async () => {
    renderUi(<PrintJobView />);
    expect(await screen.findByRole("heading", { name: job.title })).toBeTruthy();
    expect(await screen.findByText("TH VÕ THỊ SÁU · PHÒNG MÁY 1")).toBeTruthy();
    expect(screen.getByText("61/82")).toBeTruthy();
    expect(screen.getByRole("button", { name: "In 82 tem + 1 tem ngăn" })).toBeTruthy();
  });
});

describe("CaptureView", () => {
  it("shows the command line, header counts and result chips", async () => {
    renderUi(<CaptureView />);
    expect(await screen.findByText("powershell -ExecutionPolicy Bypass -File thu-ma-may.ps1 -Phien TP-PM1-7K4Q")).toBeTruthy();
    expect(screen.getByText("Khớp 1")).toBeTruthy();
    expect(screen.getByText("Cần xem 1")).toBeTruthy();
    expect(screen.getByText("Lệch serial với sổ")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Ghi 1 máy đã khớp vào sổ" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("OnboardView", () => {
  const paste = (text: string) => fireEvent.change(screen.getByLabelText("Dán từ Excel"), { target: { value: text } });
  const SHEET = "HP\tSN1\t12000000\t1\nHP\tSN1\t12000000\t2\nHP\t\t\t3";

  it("validates pasted rows and submits to the ledger", async () => {
    renderUi(<OnboardView />);
    paste(SHEET);
    expect(await screen.findByText("Trùng serial dòng 1")).toBeTruthy();
    expect(screen.getByText("Thiếu serial")).toBeTruthy();
    expect(screen.getByText("Số dư đầu kỳ của đợt nhập này")).toBeTruthy();
    fireEvent.mouseDown(screen.getByLabelText("Trường"));
    fireEvent.click(await screen.findByRole("option", { name: "THCS Trần Phú" }));
    fireEvent.click(screen.getByRole("button", { name: "Ghi 3 máy vào sổ" }));
    await waitFor(() => expect(api.onboardAssets).toHaveBeenCalled());
    expect(api.onboardAssets.mock.calls[0][0]).toMatchObject({ schoolId: "s1", rows: [{ serial: "SN1", cost: 12000000, categoryId: "cat-pc" }, {}, {}] });
  });

  it("hides money without cost access", async () => {
    access.canSeeCost = false;
    renderUi(<OnboardView />);
    paste(SHEET);
    await screen.findByText("Trùng serial dòng 1");
    expect(screen.queryByText("Nguyên giá")).toBeNull();
    expect(screen.queryByText("Số dư đầu kỳ của đợt nhập này")).toBeNull();
    expect(screen.queryByText(/Thiếu giá/)).toBeNull();
    expect(screen.queryByText(/12\.000\.000/)).toBeNull();
  });
});
