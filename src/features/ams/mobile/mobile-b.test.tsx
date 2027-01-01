import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsAssets, amsAuditRounds, amsMovements, amsPrintJobs, amsRooms, amsSchools } from "@/test/fixtures/ams-fixtures";

const nav = vi.hoisted(() => ({ navigate: vi.fn() }));
const api = vi.hoisted(() => ({
  getMovement: vi.fn(),
  listAuditRounds: vi.fn(),
  listRooms: vi.fn(),
  getRoom: vi.fn(),
  listAssets: vi.fn(),
  getSchool: vi.fn(),
  listSchools: vi.fn(),
  getPrintJob: vi.fn(),
  findByQr: vi.fn(),
  recordAuditScan: vi.fn(),
  createMovement: vi.fn(),
  changeMovementStatus: vi.fn(),
  pairLabel: vi.fn(),
  lookupLabel: vi.fn(),
  createAssetFromLabel: vi.fn(),
  listCategories: vi.fn(),
  publicByToken: vi.fn(),
}));

vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
const access = vi.hoisted(() => ({ manage: true }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => amsAccessStub(access) };
});
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => nav.navigate }));

import { MobileAuditRoomsView } from "./mobile-audit-rooms-view";
import { MobileAuditScanView } from "./mobile-audit-scan-view";
import { LabelEntry } from "@/features/ams/pages/label-entry-page";
import { ApiClientError } from "@/lib/api-client/errors";
import { amsCategories } from "@/test/fixtures/ams-fixtures";
import { MobileInstallView } from "./mobile-install-view";
import { MobileLabelOnboardView } from "./mobile-label-onboard-view";
import { MobileLabelPairView } from "./mobile-label-pair-view";
import { MobileScanView } from "./mobile-scan-view";
import { PublicLabelView } from "./public-label-view";
import { MobileMoveView } from "./mobile-move-view";
import { MobileOnboardRoomView } from "./mobile-onboard-room-view";
import { MobileSchoolView } from "./mobile-school-view";
import { MobileSignView } from "./mobile-sign-view";

const room = amsRooms.find((r) => r.id === "room-sch-tran-phu-1")!;
const inRoom = amsAssets.filter((a) => a.roomId === room.id);
const withSerial = amsAssets.find((a) => a.serial)!;
const noSerial = amsAssets.find((a) => !a.serial)!;

beforeEach(() => {
  vi.clearAllMocks();
  api.getMovement.mockImplementation(async (id: string) => {
    const m = amsMovements.find((x) => x.id === id);
    if (!m) throw new Error("miss");
    return m;
  });
  api.listAuditRounds.mockResolvedValue(amsAuditRounds);
  api.listRooms.mockResolvedValue(amsRooms.filter((r) => r.schoolId === "sch-tran-phu"));
  api.getRoom.mockResolvedValue(room);
  api.listAssets.mockResolvedValue({ items: amsAssets, total: amsAssets.length, page: 0, size: 200 });
  api.getSchool.mockResolvedValue(amsSchools.find((s) => s.id === "sch-tran-phu"));
  api.listSchools.mockResolvedValue(amsSchools);
  api.getPrintJob.mockResolvedValue(amsPrintJobs[0]);
  api.findByQr.mockImplementation(async (code: string) => {
    const a = amsAssets.find((x) => x.code === code);
    if (!a) throw new Error("miss");
    return a;
  });
  api.recordAuditScan.mockResolvedValue(undefined);
  api.pairLabel.mockResolvedValue(undefined);
  api.createMovement.mockResolvedValue(amsMovements[0]);
  api.changeMovementStatus.mockResolvedValue({});
  api.listCategories.mockResolvedValue(amsCategories);
  api.createAssetFromLabel.mockResolvedValue({ ...amsAssets[0], id: "asset-new" });
});

const typeAndSubmit = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Nhập" }));
};

describe("phone screens B", () => {
  it("install shows progress for the movement and an error for an unknown id", async () => {
    const { unmount } = renderWithQuery(<MobileInstallView movementId="mv-031" />);
    expect(await screen.findByRole("heading", { name: "Lắp máy PX-2026-031" })).toBeTruthy();
    expect(screen.getByText("0 / 82")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Vị trí sau" }));
    expect(screen.getByText("Máy 2")).toBeTruthy();
    unmount();
    renderWithQuery(<MobileInstallView movementId="nope" />);
    expect(await screen.findByText("Có lỗi xảy ra")).toBeTruthy();
  });

  it("sign keeps confirm disabled until a signature is drawn", async () => {
    renderWithQuery(<MobileSignView movementId="mv-031" />);
    expect(await screen.findByRole("heading", { name: "Ký nhận bàn giao" })).toBeTruthy();
    const confirm = screen.getByRole("button", { name: "Xác nhận đã nhận" }) as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText("Họ tên"), { target: { value: "Trần Thị Mai" } });
    fireEvent.click(screen.getByRole("checkbox"));
    expect(confirm.disabled).toBe(true);
    const pad = screen.getByLabelText("Ô ký tên");
    fireEvent.pointerDown(pad, { clientX: 5, clientY: 5, pointerId: 1 });
    fireEvent.pointerMove(pad, { clientX: 40, clientY: 30, pointerId: 1 });
    await waitFor(() => expect(confirm.disabled).toBe(false));
  });

  it("sign: unknown movement shows the error state", async () => {
    renderWithQuery(<MobileSignView movementId="nope" />);
    expect(await screen.findByText("Có lỗi xảy ra")).toBeTruthy();
  });

  it("audit rooms lists rounds with their rooms", async () => {
    renderWithQuery(<MobileAuditRoomsView />);
    expect(screen.getByRole("heading", { name: "Kiểm kê phòng máy" })).toBeTruthy();
    expect(await screen.findByText(/KK-2026-Q4-02/)).toBeTruthy();
  });

  it("audit scan counts a scanned asset and records it", async () => {
    renderWithQuery(<MobileAuditScanView roomId={room.id} roundId="aud-2026-q4-tp" />);
    expect(await screen.findByRole("heading", { name: room.name })).toBeTruthy();
    expect((await screen.findAllByText(`0 / ${inRoom.length}`)).length).toBeGreaterThan(0);
    typeAndSubmit("Mã tem thiết bị", inRoom[0].code);
    await waitFor(() => expect(api.recordAuditScan).toHaveBeenCalledWith({ roundId: "aud-2026-q4-tp", roomId: room.id, assetCode: inRoom[0].code }));
    expect((await screen.findAllByText(`1 / ${inRoom.length}`)).length).toBeGreaterThan(0);
  });

  it("school shows its name and stats", async () => {
    renderWithQuery(<MobileSchoolView schoolId="sch-tran-phu" />);
    expect(await screen.findByRole("heading", { name: "THCS Trần Phú" })).toBeTruthy();
    expect(screen.getByText("Thiết bị")).toBeTruthy();
    expect((await screen.findAllByRole("button", { name: "Nhập máy" })).length).toBe(2);
  });

  it("move needs a scanned device before it can be sent", async () => {
    renderWithQuery(<MobileMoveView />);
    expect(screen.getByRole("heading", { name: "Chuyển thiết bị" })).toBeTruthy();
    expect((screen.getByRole("button", { name: /^Gửi duyệt/ }) as HTMLButtonElement).disabled).toBe(true);
    typeAndSubmit("Mã tem thiết bị", withSerial.code);
    fireEvent.click(await screen.findByRole("button", { name: "Gửi duyệt thu hồi 1 thiết bị" }));
    await waitFor(() => expect(api.createMovement).toHaveBeenCalledWith(expect.objectContaining({ kind: "recall", assetIds: [withSerial.id] })));
  });

  it("label pair: mismatching serial is flagged, empty book serial gets filled", async () => {
    renderWithQuery(<MobileLabelPairView jobId="pj-014" />);
    expect(await screen.findByRole("heading", { name: "Dán tem · IT-2026-014" })).toBeTruthy();
    typeAndSubmit("Mã tem", withSerial.code);
    await screen.findByLabelText("Serial trên máy");
    typeAndSubmit("Serial trên máy", "WRONG-SERIAL");
    expect(await screen.findByText("Lệch serial")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Bóc dán lại" }));
    typeAndSubmit("Mã tem", noSerial.code);
    await screen.findByLabelText("Serial trên máy");
    typeAndSubmit("Serial trên máy", "NEW-SN-1");
    fireEvent.click(await screen.findByRole("button", { name: "Ghi nhận ghép tem" }));
    await waitFor(() => expect(api.pairLabel).toHaveBeenCalledWith({ assetCode: noSerial.code, serial: "NEW-SN-1" }));
  });

  describe("room onboarding", () => {
    const emptyRoom = { ...room, seats: room.seats.map((x) => (x.seatNo <= 2 ? { ...x, assetIds: [], state: "empty" as const } : x)) };
    const open = async () => {
      api.getRoom.mockResolvedValue(emptyRoom);
      renderWithQuery(<MobileOnboardRoomView roomId={room.id} />);
      expect(await screen.findByRole("heading", { name: `Nhập máy · ${room.name}` })).toBeTruthy();
      await pick("Máy tính để bàn");
      fireEvent.change(screen.getByLabelText("Model"), { target: { value: "Dell OptiPlex 3080" } });
    };

    it("saves seat through create-from-label", async () => {
      await open();
      fireEvent.click(screen.getByRole("button", { name: "Quét Tem vừa dán" }));
      typeAndSubmit("Tem vừa dán", `https://ams.erg.edu.vn/t/${TOKEN}`);
      fireEvent.click(screen.getByRole("button", { name: "Quét Serial trên máy" }));
      typeAndSubmit("Serial trên máy", "SN-1");
      fireEvent.click(screen.getByRole("radio", { name: "Hỏng" }));
      fireEvent.click(screen.getByRole("button", { name: "Lưu bàn này" }));
      await waitFor(() =>
        expect(api.createAssetFromLabel).toHaveBeenCalledWith(TOKEN, {
          categoryId: "cat-pc", model: "Dell OptiPlex 3080", serial: "SN-1", schoolId: room.schoolId, roomId: room.id, seatNo: 1, status: "in_repair", accessories: [],
        }),
      );
      expect(await screen.findByText("Bàn 2")).toBeTruthy();
    });

    it("seat without label cannot be saved", async () => {
      await open();
      expect((screen.getByRole("button", { name: "Lưu bàn này" }) as HTMLButtonElement).disabled).toBe(true);
      expect(screen.getByText(/quét tem trước khi lưu/)).toBeTruthy();
      expect(api.createAssetFromLabel).not.toHaveBeenCalled();
    });

    it("seat that already has a machine offers no save", async () => {
      renderWithQuery(<MobileOnboardRoomView roomId={room.id} />);
      await screen.findByRole("heading", { name: `Nhập máy · ${room.name}` });
      const occupied = room.seats.findIndex((x) => x.assetIds.length > 0);
      for (let i = 0; i < occupied; i += 1) fireEvent.click(screen.getByRole("button", { name: "Bàn sau" }));
      expect(screen.getByText("Đã có máy")).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Lưu bàn này" })).toBeNull();
    });
  });
});

const TOKEN = "abcdefghij0123456789_-";
const lookup = (state: "linked" | "blank" | "unknown") =>
  api.lookupLabel.mockResolvedValue({ state, assetId: state === "linked" ? "asset-9" : null, assetCode: state === "linked" ? "ERG-PC-0009" : null });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const typeAndOpen = (value: string) => {
  fireEvent.change(screen.getByLabelText("Mã tem hoặc mã tài sản"), { target: { value } });
  click("Mở");
};
const pick = async (name: string) => fireEvent.click(await screen.findByRole("radio", { name }));

describe("label scan and onboarding", () => {
  it("blank label opens onboarding", async () => {
    lookup("blank");
    renderWithQuery(<LabelEntry signedIn token={TOKEN} />);
    await waitFor(() => expect(nav.navigate).toHaveBeenCalledWith({ href: `/ams/m/label/${TOKEN}` }));
    renderWithQuery(<MobileLabelOnboardView token={TOKEN} />);
    expect(screen.getByRole("heading", { name: "Nhập máy từ tem" })).toBeTruthy();
  });

  it("linked label opens asset", async () => {
    lookup("linked");
    renderWithQuery(<LabelEntry signedIn token={TOKEN} />);
    await waitFor(() => expect(nav.navigate).toHaveBeenCalledWith({ href: "/ams/m/a/asset-9" }));
  });

  it("unknown label says it is not in the system and never opens onboarding", async () => {
    lookup("unknown");
    renderWithQuery(<LabelEntry signedIn token={TOKEN} />);
    expect(await screen.findByText("Tem không có trong hệ thống")).toBeTruthy();
    expect(nav.navigate).not.toHaveBeenCalled();
  });

  it("old plain token still resolves", async () => {
    lookup("linked");
    renderWithQuery(<MobileScanView />);
    typeAndOpen(TOKEN);
    await waitFor(() => expect(api.lookupLabel).toHaveBeenCalledWith(TOKEN));
    await waitFor(() => expect(nav.navigate).toHaveBeenCalledWith({ href: "/ams/m/a/asset-9" }));
  });

  it("garbage text is rejected without a label lookup", async () => {
    renderWithQuery(<MobileScanView />);
    typeAndOpen("not a label !");
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(api.lookupLabel).not.toHaveBeenCalled();
  });

  it("public view does not claim not found on a network failure", async () => {
    api.publicByToken.mockRejectedValue(new TypeError("Failed to fetch"));
    renderWithQuery(<PublicLabelView token={TOKEN} />);
    expect(await screen.findByText("Chưa tải được thông tin")).toBeTruthy();
    expect(screen.queryByText("Không tìm thấy thiết bị")).toBeNull();
  });

  it("public view shows not found on 404 and never the onboarding form", async () => {
    api.publicByToken.mockRejectedValue(new ApiClientError("x", "NOT_FOUND", 404));
    renderWithQuery(<PublicLabelView token={TOKEN} />);
    expect(await screen.findByText("Không tìm thấy thiết bị")).toBeTruthy();
    expect(screen.queryByText("Nhập máy từ tem")).toBeNull();
    expect(screen.getByRole("link", { name: "Đăng nhập để nhập máy" }).getAttribute("href")).toBe(`/login?redirect=%2Ft%2F${TOKEN}`);
  });

  it("public view offers sign-in for a found device too", async () => {
    api.publicByToken.mockResolvedValue(amsAssets[0]);
    renderWithQuery(<PublicLabelView token={TOKEN} />);
    expect(await screen.findByText(amsAssets[0].code)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Đăng nhập để nhập máy" })).toBeTruthy();
  });

  it("scan view blames the network, not the asset code, when the lookup fails offline", async () => {
    api.lookupLabel.mockRejectedValue(new TypeError("Failed to fetch"));
    renderWithQuery(<MobileScanView />);
    typeAndOpen(TOKEN);
    expect(await screen.findByText("Không kết nối được máy chủ. Thử lại.")).toBeTruthy();
  });

  it("scan view keeps the not-found message on a 404", async () => {
    api.findByQr.mockRejectedValue(new ApiClientError("x", "NOT_FOUND", 404));
    renderWithQuery(<MobileScanView />);
    typeAndOpen("ERG-PC-9999");
    expect(await screen.findByText(/Không tìm thấy tài sản có mã/)).toBeTruthy();
  });
});

describe("label onboarding form", () => {
  const fillAll = async () => {
    renderWithQuery(<MobileLabelOnboardView token={TOKEN} />);
    await pick("Máy tính để bàn");
    fireEvent.change(screen.getByLabelText("Model"), { target: { value: "Dell OptiPlex 3080" } });
    click("Tiếp");
    click("Quét Màn hình");
    typeAndSubmit("Màn hình", "MON-123");
    click("Tiếp");
    await pick("THCS Trần Phú");
    await pick(amsRooms.find((r) => r.schoolId === "sch-tran-phu")!.name);
    fireEvent.change(screen.getByLabelText("Số máy"), { target: { value: "7" } });
    click("Tiếp");
    await pick("Đang sửa");
  };

  const toPlaceStep = async () => {
    renderWithQuery(<MobileLabelOnboardView token={TOKEN} />);
    await pick("Máy tính để bàn");
    fireEvent.change(screen.getByLabelText("Model"), { target: { value: "Dell" } });
    click("Tiếp");
    click("Tiếp");
    await pick("THCS Trần Phú");
  };

  it("blocks Tiếp on a seat number that is not a positive integer", async () => {
    await toPlaceStep();
    await pick(amsRooms.find((r) => r.schoolId === "sch-tran-phu")!.name);
    fireEvent.change(screen.getByLabelText("Số máy"), { target: { value: "abc" } });
    expect(screen.getByText("Số máy phải là số nguyên dương.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Tiếp" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("lets a school without a room continue and saves roomId null", async () => {
    await toPlaceStep();
    expect((screen.getByLabelText("Số máy") as HTMLInputElement).disabled).toBe(true);
    click("Tiếp");
    click("Lưu máy");
    await waitFor(() => expect(api.createAssetFromLabel).toHaveBeenCalledWith(TOKEN, expect.objectContaining({ roomId: null, seatNo: null })));
  });

  it("a generic data conflict explains that the number or serial was just taken", async () => {
    api.createAssetFromLabel.mockRejectedValue(new ApiClientError("x", "DATA_CONFLICT", 409));
    await fillAll();
    click("Lưu máy");
    expect(await screen.findByText("Số máy hoặc serial vừa bị người khác dùng. Kiểm tra lại.")).toBeTruthy();
  });

  it("submits label onboarding with accessories", async () => {
    await fillAll();
    click("Lưu máy");
    const roomId = amsRooms.find((r) => r.schoolId === "sch-tran-phu")!.id;
    await waitFor(() =>
      expect(api.createAssetFromLabel).toHaveBeenCalledWith(TOKEN, {
        categoryId: "cat-pc", model: "Dell OptiPlex 3080", serial: "", schoolId: "sch-tran-phu", roomId, seatNo: 7, status: "in_repair",
        accessories: [{ kind: "monitor", serial: "MON-123" }],
      }),
    );
    await waitFor(() => expect(nav.navigate).toHaveBeenCalledWith({ href: "/ams/m/a/asset-new" }));
  });

  it("already linked conflict jumps to asset", async () => {
    api.createAssetFromLabel.mockRejectedValue(new ApiClientError("x", "AMS_LABEL_LINKED", 409));
    lookup("linked");
    await fillAll();
    click("Lưu máy");
    await waitFor(() => expect(nav.navigate).toHaveBeenCalledWith({ href: "/ams/m/a/asset-9" }));
  });

  it("duplicate serial keeps the form and explains", async () => {
    api.createAssetFromLabel.mockRejectedValue(new ApiClientError("x", "AMS_SERIAL_DUPLICATE", 409));
    await fillAll();
    click("Lưu máy");
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lưu máy" })).toBeTruthy();
    expect(nav.navigate).not.toHaveBeenCalled();
  });
});
