import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import type { CompanySettings } from "../../api/timekeeping-types";
import { CompanySettingsGate } from "./company-settings-gate";
import { PolicyPanel } from "./policy-panel";
import { timeToMinutes } from "../../components/punch/punch-format";
import { policyToForm, shiftTimes, validatePolicy } from "./policy-model";
import { ShiftDialog } from "./shift-dialog";
import { formToShiftCommand, shiftToForm, takenWeekdays } from "./shift-model";
import { ShiftsPanel } from "./shifts-panel";

const h = vi.hoisted(() => ({ api: { companySettings: vi.fn(), saveCompanySettings: vi.fn(), saveShift: vi.fn() } }));
vi.mock("../../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: h.api }));
vi.mock("@tanstack/react-router", () => ({ useBlocker: () => ({ status: "idle" }) }));

const WEEK = { id: "w", name: "Ca hành chính", startTime: "08:00:00", endTime: "17:00:00", workUnits: 1, weekdays: [1, 2, 3, 4, 5], active: true };
const SAT = { id: "s", name: "Ca thứ 7", startTime: "08:00:00", endTime: "12:00:00", workUnits: 0.5, weekdays: [6], active: true };
const SETTINGS: CompanySettings = {
  policy: {
    lateToleranceMin: 5, lateBlockMin: 15, explanationsPerMonth: 3, explanationWindowDays: 3, annualLeaveDays: 12, seniorityStepYears: 5,
    lockDayOfMonth: 1, inOpensBeforeMin: 120, outClosesAtMin: 1440, inRemindAfterStartMin: 30, outRemindAfterEndMin: 90,
    updatedAt: "2026-12-28T07:00:00+07:00",
  },
  shifts: [WEEK, SAT],
};

const withClient = (ui: ReactElement) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } })}>{ui}</QueryClientProvider>
);

beforeEach(() => {
  vi.clearAllMocks();
  h.api.companySettings.mockResolvedValue(SETTINGS);
});

describe("company policy model", () => {
  it("writes the OUT close as a time up to 24:00 and shows each shift's clock times", () => {
    const form = policyToForm(SETTINGS.policy!);
    expect(form.outClosesAt).toBe("24:00");
    expect(shiftTimes(WEEK, form)).toEqual({ inOpens: "06:00", outCloses: "24:00" });
    expect(timeToMinutes("24:01")).toBeNaN();
    expect(validatePolicy({ ...form, outClosesAt: "16:00" }, [WEEK]).outClosesAt).toBe('Giờ đóng chấm ra phải sau giờ tan của "Ca hành chính"');
  });
});

describe("PolicyPanel", () => {
  const open = () => render(withClient(<PolicyPanel settings={SETTINGS} />));
  const save = () => screen.getByRole("button", { name: "Lưu thay đổi" });

  it("sends the policy with the version it was read from", async () => {
    h.api.saveCompanySettings.mockResolvedValue(SETTINGS);
    open();
    expect(screen.getByLabelText("Ngày chốt công hằng tháng")).toHaveValue(1);
    fireEvent.change(screen.getByLabelText("Đóng chấm ra lúc"), { target: { value: "23:30" } });
    fireEvent.click(save());
    await waitFor(() => expect(h.api.saveCompanySettings).toHaveBeenCalled());
    expect(h.api.saveCompanySettings.mock.calls[0][0]).toMatchObject({ outClosesAtMin: 1410, inOpensBeforeMin: 120, expectedUpdatedAt: "2026-12-28T07:00:00+07:00" });
    expect(h.api.saveCompanySettings.mock.calls[0][0]).not.toHaveProperty("inRemindAfterStartMin");
    expect(h.api.saveCompanySettings.mock.calls[0][0]).not.toHaveProperty("outRemindAfterEndMin");
  });

  it("shows the saved numbers from the save's own answer, even when a follow-up read would fail", async () => {
    h.api.saveCompanySettings.mockResolvedValue({ ...SETTINGS, policy: { ...SETTINGS.policy, lateToleranceMin: 7, updatedAt: "2026-12-28T09:00:00+07:00" } });
    h.api.companySettings.mockRejectedValue(new ApiClientError("Lỗi", "INTERNAL", 500));
    h.api.companySettings.mockResolvedValueOnce(SETTINGS);
    render(withClient(<CompanySettingsGate>{(settings) => <PolicyPanel settings={settings} />}</CompanySettingsGate>));
    fireEvent.change(await screen.findByLabelText("Dung sai đi muộn"), { target: { value: "7" } });
    fireEvent.click(save());
    await waitFor(() => expect(screen.getByRole("button", { name: "Huỷ" })).toBeDisabled());
    await new Promise((done) => setTimeout(done, 50));
    expect(screen.getByLabelText("Dung sai đi muộn")).toHaveValue(7);
    expect(screen.getByRole("button", { name: "Huỷ" })).toBeDisabled();
  });

  it("keeps what was typed when the reload itself fails", async () => {
    h.api.saveCompanySettings.mockRejectedValue(new ApiClientError("Cấu hình vừa được người khác sửa", "STALE_SETTINGS", 409));
    h.api.companySettings.mockRejectedValue(new ApiClientError("Lỗi", "INTERNAL", 500));
    h.api.companySettings.mockResolvedValueOnce(SETTINGS);
    render(withClient(<CompanySettingsGate>{(settings) => <PolicyPanel settings={settings} />}</CompanySettingsGate>));
    fireEvent.change(await screen.findByLabelText("Dung sai đi muộn"), { target: { value: "7" } });
    fireEvent.click(save());
    fireEvent.click(await screen.findByRole("button", { name: "Tải lại" }));
    await waitFor(() => expect(h.api.companySettings.mock.calls.length).toBeGreaterThan(1));
    await new Promise((done) => setTimeout(done, 50));
    expect(screen.getByLabelText("Dung sai đi muộn")).toHaveValue(7);
    expect(screen.getByText(/người khác sửa/)).toBeInTheDocument();
  });

  it("keeps what was typed on 409 and offers to reload", async () => {
    h.api.saveCompanySettings.mockRejectedValue(new ApiClientError("Cấu hình vừa được người khác sửa, tải lại rồi lưu lại", "STALE_SETTINGS", 409));
    h.api.companySettings.mockResolvedValue({ ...SETTINGS, policy: { ...SETTINGS.policy, lateToleranceMin: 9, updatedAt: "2026-12-28T08:00:00+07:00" } });
    h.api.companySettings.mockResolvedValueOnce(SETTINGS);
    // Through the gate, as on the page: the panel's settings come from the same query "Tải lại" refetches.
    render(withClient(<CompanySettingsGate>{(settings) => <PolicyPanel settings={settings} />}</CompanySettingsGate>));
    fireEvent.change(await screen.findByLabelText("Dung sai đi muộn"), { target: { value: "7" } });
    fireEvent.click(save());
    expect(await screen.findByText(/người khác sửa/)).toBeInTheDocument();
    expect(screen.getByLabelText("Dung sai đi muộn")).toHaveValue(7);
    fireEvent.click(screen.getByRole("button", { name: "Tải lại" }));
    await waitFor(() => expect(screen.getByLabelText("Dung sai đi muộn")).toHaveValue(9));
  });

  it("says 'no permission' to a manager of single schools", async () => {
    h.api.companySettings.mockRejectedValue(new ApiClientError("Forbidden", "FORBIDDEN", 403));
    render(withClient(<CompanySettingsGate>{() => <p>nội dung</p>}</CompanySettingsGate>));
    expect(await screen.findByText("Bạn không có quyền xem phần này")).toBeInTheDocument();
  });
});

describe("company shifts", () => {
  it("knows which days other switched-on shifts hold, and sends no school", () => {
    expect([...takenWeekdays([WEEK, SAT], "w")]).toEqual([[6, "Ca thứ 7"]]);
    expect(takenWeekdays([{ ...SAT, active: false }]).size).toBe(0);
    expect(shiftToForm(undefined, takenWeekdays([WEEK, SAT])).weekdays).toEqual([]);
    expect(formToShiftCommand(shiftToForm(SAT))).not.toHaveProperty("schoolId");
  });

  it("disables a day another shift holds and names that shift", () => {
    render(withClient(<ShiftDialog onClose={vi.fn()} shift={SAT} shifts={[WEEK, SAT]} />));
    expect(screen.getByRole("checkbox", { name: "T2" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("checkbox", { name: "CN" })).not.toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText('T2, T3, T4, T5, T6 đã thuộc "Ca hành chính"')).toBeInTheDocument();
  });

  it("on a replaced shift shows the server message and lets go of the old row", async () => {
    h.api.saveShift.mockRejectedValue(new ApiClientError("Ca đã được sửa, tải lại danh sách", "SHIFT_REPLACED", 409));
    const onClose = vi.fn();
    const dialog = render(withClient(<ShiftDialog onClose={onClose} shift={SAT} shifts={[WEEK, SAT]} />));
    fireEvent.click(screen.getByRole("button", { name: "Lưu ca" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    dialog.unmount();
    render(withClient(<CompanySettingsGate>{(settings) => <ShiftsPanel shifts={settings.shifts ?? []} />}</CompanySettingsGate>));
    fireEvent.click(await screen.findByRole("switch", { name: "Đang áp dụng Ca thứ 7" }));
    fireEvent.click(screen.getByRole("button", { name: "Tắt ca" }));
    expect(await screen.findByText("Ca đã được sửa, tải lại danh sách")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Tắt ca" })).not.toBeInTheDocument());
    expect(h.api.companySettings).toHaveBeenCalledTimes(2);
  });

  it("asks the same confirmation when the dialog switches a running shift off", async () => {
    h.api.saveShift.mockResolvedValue({});
    render(withClient(<ShiftDialog onClose={vi.fn()} shift={SAT} shifts={[WEEK, SAT]} />));
    fireEvent.click(screen.getByRole("switch", { name: "Đang áp dụng" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu ca" }));
    expect(await screen.findByText(/các ngày T7 không ai chấm công ca này/)).toBeInTheDocument();
    expect(h.api.saveShift).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Tắt ca" }));
    await waitFor(() => expect(h.api.saveShift).toHaveBeenCalledWith("s", expect.objectContaining({ active: false })));
  });

  it("confirms before switching a shift off, and shows the server's overlap message", async () => {
    h.api.saveShift.mockRejectedValueOnce(new ApiClientError('Trùng thứ 7 với "Ca khác"', "SHIFT_OVERLAP", 409)).mockResolvedValue({});
    render(withClient(<ShiftsPanel shifts={[WEEK, { ...SAT, active: false }]} />));
    expect(screen.getByRole("heading", { name: "Đã tắt" })).toBeInTheDocument();
    expect(screen.queryByRole("switch", { name: "Đang áp dụng Ca thứ 7" })).not.toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Đã tắt Ca thứ 7" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("switch", { name: "Đã tắt Ca thứ 7" }));
    expect(await screen.findByText('Trùng thứ 7 với "Ca khác"')).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "Đang áp dụng Ca hành chính" }));
    expect(screen.getByText(/không ai chấm công ca này/)).toBeInTheDocument();
    expect(h.api.saveShift).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Tắt ca" }));
    await waitFor(() => expect(h.api.saveShift).toHaveBeenLastCalledWith("w", expect.objectContaining({ active: false })));
  });
});
