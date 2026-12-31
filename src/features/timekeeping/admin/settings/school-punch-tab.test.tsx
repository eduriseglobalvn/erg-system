import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import type { SchoolAssignment, SchoolSlot } from "../../api/timekeeping-types";
import { SchoolPunchPanel } from "./school-punch-tab";
import { TimekeepingSettingsPage } from "./timekeeping-settings-page";

const h = vi.hoisted(() => ({
  api: { assignments: vi.fn(), save: vi.fn(), stop: vi.fn(), candidates: vi.fn(), periodOptions: vi.fn() },
  admin: { sites: vi.fn() },
}));
vi.mock("../../api/school-punch-api", () => ({ schoolPunchApi: h.api }));
vi.mock("../../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: h.admin }));
vi.mock("../../api/timekeeping-admin-query", () => ({ useTimekeepingSchools: () => ({ data: [{ id: "s1", name: "Cơ sở A" }], refetch: vi.fn() }) }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => ({}), useBlocker: () => ({ status: "idle" }) }));

// The MUI date field is not typeable in jsdom; a plain input stands in.
vi.mock("@mui/x-date-pickers/DatePicker", () => ({
  DatePicker: ({ disabled, label, onChange, slotProps, value }: { disabled?: boolean; label: string; slotProps?: { textField?: { helperText?: string } }; onChange: (value: unknown) => void; value: { format: (f: string) => string } | null }) => (
    <>
      <input aria-label={label} disabled={disabled} onChange={(event) => onChange(event.target.value ? { format: () => event.target.value, isValid: () => true } : null)} value={value?.format("YYYY-MM-DD") ?? ""} />
      {slotProps?.textField?.helperText}
    </>
  ),
}));

const SLOT: SchoolSlot = { slotId: "1-PM-6", weekday: 1, start: "14:00", end: "15:30", className: "6A1", subjectName: "Tin học", missing: false };
const ACTIVE: SchoolAssignment = { id: "a1", userId: "u1", userName: "Nguyễn A", schoolId: "s1", from: "2020-01-06", to: "2099-05-31", status: "ACTIVE", slots: [SLOT] };

const onAddSite = vi.fn();
const withClient = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const open = () => withClient(<SchoolPunchPanel onAddSite={onAddSite} />);
const apiError = (status: number, message: string) => new ApiClientError(message, "X", status);

beforeEach(() => {
  vi.clearAllMocks();
  h.admin.sites.mockResolvedValue([{ id: "st1", active: true }]);
  h.api.assignments.mockResolvedValue([ACTIVE]);
  h.api.candidates.mockResolvedValue([{ userId: "u1", userName: "Nguyễn A" }]);
  h.api.periodOptions.mockResolvedValue({ hasSite: true, slots: [SLOT] });
  h.api.save.mockResolvedValue(ACTIVE);
  h.api.stop.mockResolvedValue({ ...ACTIVE, status: "STOPPED" });
});

describe("the tab itself", () => {
  it("does not promise «from today» and has Gán người as its one contained button", async () => {
    const { container } = withClient(<TimekeepingSettingsPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "Chấm tại trường" }));
    await screen.findByText("Nguyễn A");
    expect(screen.getByText("Áp dụng theo cơ sở")).toBeInTheDocument();
    const contained = [...container.querySelectorAll(".MuiButton-contained")].filter((node) => !node.closest("[hidden]"));
    expect(contained.map((node) => node.textContent)).toEqual(["Gán người"]);
  });
});

describe("assignment list", () => {
  it("shows each assignment with its lessons, dates and status", async () => {
    h.api.assignments.mockResolvedValue([ACTIVE, { ...ACTIVE, id: "a2", userName: "Trần B", status: "STOPPED", slots: [{ ...SLOT, missing: true }] }]);
    open();
    expect(await screen.findByText("Nguyễn A")).toBeInTheDocument();
    expect(screen.getAllByText("Thứ 2 · 14:00–15:30 · 6A1 · Tin học")).toHaveLength(2);
    expect(screen.getAllByText("06/01/2020 – 31/05/2099")).toHaveLength(2);
    expect(screen.getByText("Đang áp dụng")).toBeInTheDocument();
    expect(screen.getByText("Đã dừng")).toBeInTheDocument();
    expect(screen.getByText("Tiết này không còn trong lịch")).toBeInTheDocument();
    // A stopped one cannot be edited or stopped again.
    expect(screen.queryByRole("button", { name: "Sửa Trần B" })).not.toBeInTheDocument();
    expect(h.api.assignments).toHaveBeenCalledWith({ schoolId: "s1" }, expect.anything());
  });

  it("says so when nobody is assigned", async () => {
    h.api.assignments.mockResolvedValue([]);
    open();
    expect(await screen.findByText("Chưa gán ai")).toBeInTheDocument();
  });

  it("offers a retry when the list fails", async () => {
    h.api.assignments.mockRejectedValueOnce(apiError(500, "x"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Tải lại" }));
    expect(await screen.findByText("Nguyễn A")).toBeInTheDocument();
  });

  it("locks assigning and points to the sites tab when the school has no place to punch", async () => {
    h.admin.sites.mockResolvedValue([{ id: "st1", active: false }]);
    open();
    expect(await screen.findByText("Trường này chưa có địa điểm chấm công.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gán người" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Thêm địa điểm" }));
    expect(onAddSite).toHaveBeenCalled();
  });
});

describe("sites that do not load", () => {
  it("says why assigning is locked and offers a retry", async () => {
    h.admin.sites.mockRejectedValueOnce(apiError(500, "x"));
    open();
    expect(await screen.findByText("Không tải được địa điểm của trường.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tải lại" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Gán người" })).toBeEnabled());
  });
});

describe("stopping", () => {
  it("says an upcoming assignment will not be applied, not that today's punch is gone", async () => {
    h.api.assignments.mockResolvedValue([{ ...ACTIVE, status: "UPCOMING" }]);
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Dừng Nguyễn A" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Lượt gán này sẽ không được áp dụng.")).toBeInTheDocument();
    expect(within(dialog).queryByText(/Từ lúc này/)).not.toBeInTheDocument();
  });

  it("reads the list again after a refusal, so a row stopped elsewhere stops looking active", async () => {
    h.api.stop.mockRejectedValue(apiError(409, "Lượt gán đã dừng"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Dừng Nguyễn A" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Dừng" }));
    expect(await screen.findByText("Lượt gán đã dừng")).toBeInTheDocument();
    await waitFor(() => expect(h.api.assignments).toHaveBeenCalledTimes(2));
  });

  it("asks first, then stops", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Dừng Nguyễn A" }));
    const dialog = screen.getByRole("dialog", { name: "Dừng lượt gán của Nguyễn A?" });
    expect(h.api.stop).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Dừng" }));
    await waitFor(() => expect(h.api.stop).toHaveBeenCalledWith("a1"));
    await waitFor(() => expect(h.api.assignments).toHaveBeenCalledTimes(2));
  });
});

describe("assign dialog", () => {
  const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu lượt gán" }));
  const date = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const openNew = async () => {
    open();
    await screen.findByText("Nguyễn A");
    fireEvent.click(screen.getByRole("button", { name: "Gán người" }));
  };
  it("says this punch is on top of the usual working day", async () => {
    await openNew();
    expect(screen.getByText("Người này vẫn chấm công ngày như thường, và chấm thêm một lần vào/ra tại trường.")).toBeInTheDocument();
  });
  const pick = async () => {
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Chọn người" }));
    fireEvent.click(await screen.findByRole("option", { name: "Nguyễn A" }));
  };

  it("asks for what is missing before sending", async () => {
    await openNew();
    save();
    expect(screen.getByText("Chọn một người")).toBeInTheDocument();
    expect(screen.getByText("Chọn từ ngày và đến ngày")).toBeInTheDocument();
    expect(h.api.save).not.toHaveBeenCalled();
  });

  it("creates from the school's own people and their weekly lessons", async () => {
    await openNew();
    await pick();
    fireEvent.click(await screen.findByRole("checkbox", { name: "Thứ 2 · 14:00–15:30 · 6A1 · Tin học" }));
    date("Từ ngày", "2099-01-04");
    date("Đến ngày", "2099-05-31");
    save();
    await waitFor(() => expect(h.api.save).toHaveBeenCalledWith(undefined, { userId: "u1", schoolId: "s1", slotIds: ["1-PM-6"], from: "2099-01-04", to: "2099-05-31" }));
    expect(h.api.candidates).toHaveBeenCalledWith("s1", expect.anything());
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("refuses a typed start date before today without asking the server", async () => {
    await openNew();
    await pick();
    fireEvent.click(await screen.findByRole("checkbox", { name: "Thứ 2 · 14:00–15:30 · 6A1 · Tin học" }));
    date("Từ ngày", "2020-01-06");
    date("Đến ngày", "2099-05-31");
    save();
    expect(screen.getByText("Ngày bắt đầu phải từ hôm nay")).toBeInTheDocument();
    expect(h.api.save).not.toHaveBeenCalled();
  });

  it("names the chosen lessons the new start date leaves out", async () => {
    const other: SchoolSlot = { ...SLOT, slotId: "3-AM-1", weekday: 3, start: "07:30", end: "08:15" };
    h.api.assignments.mockResolvedValue([{ ...ACTIVE, from: "2099-01-04", status: "UPCOMING", slots: [SLOT, other] }]);
    h.api.periodOptions.mockImplementation(async ({ from }) => ({ hasSite: true, slots: from === "2099-02-01" ? [SLOT] : [SLOT, other] }));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Sửa Nguyễn A" }));
    await screen.findByRole("checkbox", { name: "Thứ 4 · 07:30–08:15 · 6A1 · Tin học" });
    expect(screen.queryByText(/sẽ không được lưu/)).not.toBeInTheDocument();
    date("Từ ngày", "2099-02-01");
    expect(await screen.findByText("Không có trong lịch từ ngày đã chọn nên sẽ không được lưu: Thứ 4 · 07:30–08:15 · 6A1 · Tin học")).toBeInTheDocument();
  });

  it("says when the person has no published lesson here", async () => {
    h.api.periodOptions.mockResolvedValue({ hasSite: true, slots: [] });
    await openNew();
    await pick();
    expect(await screen.findByText("Người này chưa có tiết dạy đã công bố ở trường này từ ngày đã chọn.")).toBeInTheDocument();
  });

  it("keeps the dialog and shows the server's refusal", async () => {
    h.api.save.mockRejectedValue(apiError(409, "Người này đã có lượt gán trùng ngày"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Sửa Nguyễn A" }));
    await screen.findByRole("checkbox", { name: "Thứ 2 · 14:00–15:30 · 6A1 · Tin học" });
    save();
    expect(await screen.findByText("Người này đã có lượt gán trùng ngày")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps who and where on an edit, and lets a lost lesson be kept or dropped", async () => {
    const lost: SchoolSlot = { ...SLOT, slotId: "3-AM-1", weekday: 3, start: "07:30", end: "08:15", missing: true };
    h.api.assignments.mockResolvedValue([{ ...ACTIVE, slots: [SLOT, lost] }]);
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Sửa Nguyễn A" }));
    const kept = await screen.findByRole("checkbox", { name: "Thứ 4 · 07:30–08:15 · 6A1 · Tin học (Tiết này không còn trong lịch)" });
    expect(kept).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Chọn người" })).toBeDisabled();
    // Already started: its first day cannot move.
    expect(screen.getByLabelText("Từ ngày")).toBeDisabled();
    const note = "Đổi tiết áp dụng từ ngày mai. Hôm nay vẫn theo các tiết cũ.";
    expect(screen.queryByText(note)).not.toBeInTheDocument();
    fireEvent.click(kept);
    expect(screen.getByText(note)).toBeInTheDocument();
    save();
    await waitFor(() => expect(h.api.save).toHaveBeenCalledWith("a1", { userId: "u1", schoolId: "s1", slotIds: ["1-PM-6"], from: "2020-01-06", to: "2099-05-31" }));
  });
});

describe("settings tab", () => {
  it("is hidden when the server does not have the API yet", async () => {
    h.api.assignments.mockRejectedValue(apiError(404, "Not found"));
    withClient(<TimekeepingSettingsPage />);
    await waitFor(() => expect(screen.queryByRole("tab", { name: "Chấm tại trường" })).not.toBeInTheDocument());
    expect(screen.getByRole("tab", { name: "Ca làm việc" })).toBeInTheDocument();
  });

  it("asks only for the chosen school's assignments", async () => {
    withClient(<TimekeepingSettingsPage />);
    await waitFor(() => expect(h.api.assignments).toHaveBeenCalled());
    expect(h.api.assignments.mock.calls.map((call) => call[0])).toEqual([{ schoolId: "s1" }]);
  });

  it("is there otherwise", async () => {
    withClient(<TimekeepingSettingsPage />);
    expect(await screen.findByRole("tab", { name: "Chấm tại trường" })).toBeInTheDocument();
  });
});
