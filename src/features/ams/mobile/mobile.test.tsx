import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { ApiClientError } from "@/lib/api-client/errors";
import { amsAssetEvents, amsAssets, amsIncidents, amsSchools, amsTasks } from "@/test/fixtures/ams-fixtures";

const nav = vi.hoisted(() => ({ navigate: vi.fn() }));
const api = vi.hoisted(() => ({
  listTasks: vi.fn(),
  listSchools: vi.fn(),
  listAssets: vi.fn(),
  getAsset: vi.fn(),
  assetEvents: vi.fn(),
  findByQr: vi.fn(),
  reportIncident: vi.fn(),
  getIncident: vi.fn(),
  updateIncident: vi.fn(),
}));

vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
const access = vi.hoisted(() => ({ manage: true }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => amsAccessStub(access) };
});
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => nav.navigate }));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({ useAuthSession: () => ({ account: { fullName: "Hoàng Đức Mạnh", email: "m@erg.edu.vn" }, session: { permissions: [] } }) }));
const detector = vi.hoisted(() => ({ fail: false }));
vi.mock("barcode-detector/ponyfill", () => {
  if (detector.fail) throw new Error("wasm failed");
  return { BarcodeDetector: class { detect = async () => []; }, setZXingModuleOverrides: vi.fn() };
});
vi.mock("@/hooks/use-online-status", () => ({ useOnlineStatus: () => true }));

import { MobileAssetView } from "./mobile-asset-view";
import { MobileHomeView } from "./mobile-home-view";
import { MobileMenuView } from "./mobile-menu-view";
import { MobileReportView } from "./mobile-report-view";
import { MobileScanView } from "./mobile-scan-view";
import { MobileScanInput } from "./scan-input";
import { MobileSearchView } from "./mobile-search-view";
import { MobileSyncView } from "./mobile-sync-view";
import { MobileTaskDetailView } from "./mobile-task-detail-view";
import { MobileTasksView } from "./mobile-tasks-view";

const asset = amsAssets[0];

beforeEach(() => {
  vi.clearAllMocks();
  api.listTasks.mockResolvedValue(amsTasks);
  api.listSchools.mockResolvedValue(amsSchools);
  api.listAssets.mockResolvedValue({ items: amsAssets.slice(0, 3), total: 3, page: 0, size: 20 });
  api.getAsset.mockResolvedValue(asset);
  api.assetEvents.mockResolvedValue(amsAssetEvents);
  api.getIncident.mockResolvedValue(amsIncidents[0]);
  api.reportIncident.mockResolvedValue(amsIncidents[0]);
  api.updateIncident.mockResolvedValue(amsIncidents[0]);
});

describe("phone screens", () => {
  it("home greets by first name and lists today's work", async () => {
    renderWithQuery(<MobileHomeView />);
    expect(screen.getByRole("heading", { name: "Chào Mạnh" })).toBeTruthy();
    expect(await screen.findByText(amsTasks[0].title)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mở" }));
    expect(nav.navigate).toHaveBeenCalledWith({ href: "/ams/timekeeping" });
  });

  it("scan: unknown code shows a not-found message, known code opens the asset", async () => {
    api.findByQr.mockRejectedValueOnce(new ApiClientError("miss", "NOT_FOUND", 404));
    renderWithQuery(<MobileScanView />);
    expect(screen.getByRole("heading", { name: "Quét tem QR" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Mã tem hoặc mã tài sản"), { target: { value: "XXX" } });
    fireEvent.click(screen.getByRole("button", { name: "Mở" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Không tìm thấy");
    expect(nav.navigate).not.toHaveBeenCalled();

    api.findByQr.mockResolvedValueOnce(asset);
    fireEvent.click(screen.getByRole("button", { name: "Mở" }));
    await waitFor(() => expect(nav.navigate).toHaveBeenCalledWith({ href: `/ams/m/a/${asset.id}` }));
  });

  it("asset shows code and serial, never cost", async () => {
    renderWithQuery(<MobileAssetView assetId={asset.id} />);
    expect(await screen.findByRole("heading", { name: asset.code })).toBeTruthy();
    expect(screen.getByText("Serial")).toBeTruthy();
    expect(screen.queryByText(/Giá mua|Nguyên giá/)).toBeNull();
  });

  it("report sends the incident with the chosen severity", async () => {
    renderWithQuery(<MobileReportView assetId={asset.id} />);
    expect(screen.getByRole("heading", { name: "Ghi sự cố" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Không dùng được" }));
    fireEvent.click(screen.getByRole("button", { name: "Ghi sự cố" }));
    await waitFor(() => expect(api.reportIncident).toHaveBeenCalledWith({ assetId: asset.id, title: "Không lên nguồn", severity: "high", photoCount: 0 }));
  });

  it("tasks lists open work and shows an empty state when there is none", async () => {
    renderWithQuery(<MobileTasksView />);
    expect(screen.getByRole("heading", { name: "Việc của tôi" })).toBeTruthy();
    expect(await screen.findByText(amsTasks[1].title)).toBeTruthy();
  });

  it("tasks: empty list gives an empty state", async () => {
    api.listTasks.mockResolvedValue([]);
    renderWithQuery(<MobileTasksView />);
    expect(await screen.findByText("Chưa có việc nào")).toBeTruthy();
  });

  it("task detail resolves an incident task", async () => {
    renderWithQuery(<MobileTaskDetailView taskId="tsk-1" />);
    expect(await screen.findByRole("heading", { name: "Sự cố SC-2026-198" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Hoàn tất, báo giáo viên" }));
    await waitFor(() => expect(api.updateIncident).toHaveBeenCalledWith("inc-198", { status: "resolved" }));
  });

  it("sync shows the network state", () => {
    renderWithQuery(<MobileSyncView />);
    expect(screen.getByRole("heading", { name: "Đồng bộ & dữ liệu trong máy" })).toBeTruthy();
    expect(screen.getByText("Đang có mạng")).toBeTruthy();
  });

  it("search lists matches", async () => {
    renderWithQuery(<MobileSearchView />);
    expect(screen.getByRole("heading", { name: "Tìm tài sản" })).toBeTruthy();
    expect(await screen.findByText(amsAssets[0].code)).toBeTruthy();
    expect(screen.getByText(/3 kết quả/)).toBeTruthy();
  });

  it("menu shows the user and the desktop-only note", () => {
    renderWithQuery(<MobileMenuView />);
    expect(screen.getByRole("heading", { name: "Hoàng Đức Mạnh" })).toBeTruthy();
    expect(screen.getByText(/chỉ có trên bản desktop/)).toBeTruthy();
  });
});

describe("serial scan input camera", () => {
  const stream = { getTracks: () => [{ stop: vi.fn() }] };
  const setMedia = (getUserMedia: unknown) => Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
  const typeSerial = () => {
    fireEvent.change(screen.getByLabelText("Serial trên máy"), { target: { value: "9QW3T25" } });
    expect(screen.getByLabelText("Serial trên máy")).toHaveValue("9QW3T25");
  };

  it("serial input offers camera when getUserMedia exists", () => {
    setMedia(vi.fn().mockResolvedValue(stream));
    renderWithQuery(<MobileScanInput kind="serial" label="Serial trên máy" onCode={vi.fn()} />);
    expect(screen.getByLabelText("Khung camera đang ngắm tem")).toBeInTheDocument();
  });

  it("falls back to typing when camera is denied", async () => {
    setMedia(vi.fn().mockRejectedValue(new Error("denied")));
    renderWithQuery(<MobileScanInput kind="serial" label="Serial trên máy" onCode={vi.fn()} />);
    await waitFor(() => expect(screen.queryByLabelText("Khung camera đang ngắm tem")).not.toBeInTheDocument());
    typeSerial();
  });

  it("falls back to typing when detector fails to load", async () => {
    detector.fail = true;
    vi.resetModules();
    setMedia(vi.fn().mockResolvedValue(stream));
    const { MobileScanInput: Fresh } = await import("./scan-input");
    renderWithQuery(<Fresh kind="serial" label="Serial trên máy" onCode={vi.fn()} />);
    await waitFor(() => expect(screen.queryByLabelText("Khung camera đang ngắm tem")).not.toBeInTheDocument());
    typeSerial();
    detector.fail = false;
  });
});
