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
}));

vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => nav.navigate }));

import { MobileAuditRoomsView } from "./mobile-audit-rooms-view";
import { MobileAuditScanView } from "./mobile-audit-scan-view";
import { MobileInstallView } from "./mobile-install-view";
import { MobileLabelPairView } from "./mobile-label-pair-view";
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

  it("onboard room steps through seats", async () => {
    renderWithQuery(<MobileOnboardRoomView roomId={room.id} />);
    expect(await screen.findByRole("heading", { name: `Nhập máy · ${room.name}` })).toBeTruthy();
    expect(screen.getByText("Bàn 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Hỏng" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu bàn này, sang bàn kế" }));
    expect(screen.getByText("Bàn 2")).toBeTruthy();
    expect(screen.getByText(`Đã đối chiếu 1 / ${room.seats.length}`)).toBeTruthy();
  });
});
