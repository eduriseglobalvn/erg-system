import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { todayInput } from "@/domain/formatters/format-date";
import type { SchoolAssignment, SchoolSlot } from "../../api/timekeeping-types";
import { SchoolPunchDialog } from "./school-punch-dialog";

const h = vi.hoisted(() => ({ api: { save: vi.fn(), candidates: vi.fn(), periodOptions: vi.fn() } }));
vi.mock("../../api/school-punch-api", () => ({ schoolPunchApi: h.api }));
vi.mock("@mui/x-date-pickers/DatePicker", () => ({
  DatePicker: ({ label, onChange, slotProps, value }: { label: string; slotProps?: { textField?: { helperText?: string } }; onChange: (value: unknown) => void; value: { format: (f: string) => string } | null }) => (
    <>
      <input aria-label={label} onChange={(event) => onChange(event.target.value ? { format: () => event.target.value, isValid: () => true } : null)} value={value?.format("YYYY-MM-DD") ?? ""} />
      {slotProps?.textField?.helperText}
    </>
  ),
}));

const SLOT: SchoolSlot = { slotId: "1-PM-6", weekday: 1, start: "14:00", end: "15:30", className: "6A1", subjectName: "Tin học", missing: false };
const GONE: SchoolSlot = { ...SLOT, slotId: "3-AM-1", weekday: 3, start: "07:30", end: "08:15" };
const STARTED: SchoolAssignment = { id: "a1", userId: "u1", userName: "Nguyễn A", schoolId: "s1", from: "2020-01-06", to: "2099-05-31", status: "ACTIVE", slots: [SLOT] };
const NAME = "Thứ 2 · 14:00–15:30 · 6A1 · Tin học";

const onAddSite = vi.fn();
const open = (assignment?: SchoolAssignment) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <SchoolPunchDialog assignment={assignment} onAddSite={onAddSite} onClose={vi.fn()} schoolId="s1" schools={[{ id: "s1", name: "Cơ sở A" }, { id: "s2", name: "Cơ sở B" }]} />
  </QueryClientProvider>,
);
const date = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu lượt gán" }));
const pick = async (name: string) => {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Chọn người" }));
  fireEvent.click(await screen.findByRole("option", { name }));
};

beforeEach(() => {
  vi.clearAllMocks();
  h.api.candidates.mockResolvedValue([{ userId: "u1", userName: "Nguyễn A" }, { userId: "u2", userName: "Trần B" }]);
  h.api.periodOptions.mockResolvedValue({ hasSite: true, slots: [SLOT] });
  h.api.save.mockResolvedValue(STARTED);
});

describe("the end date of a started assignment", () => {
  it("cannot be before today", async () => {
    open(STARTED);
    await screen.findByRole("checkbox", { name: NAME });
    date("Đến ngày", "2020-02-01");
    save();
    expect(screen.getByText("Đến ngày phải từ hôm nay")).toBeInTheDocument();
    expect(h.api.save).not.toHaveBeenCalled();
  });

  it("cannot be today when the lessons change, since those start tomorrow", async () => {
    h.api.periodOptions.mockResolvedValue({ hasSite: true, slots: [SLOT, GONE] });
    open(STARTED);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Thứ 4 · 07:30–08:15 · 6A1 · Tin học" }));
    date("Đến ngày", todayInput());
    save();
    expect(screen.getByText("Đổi tiết áp dụng từ ngày mai, nên Đến ngày phải từ ngày mai")).toBeInTheDocument();
    expect(h.api.save).not.toHaveBeenCalled();
  });
});

describe("saved lessons of a started assignment", () => {
  it("keeps one that is no longer offered under its id, without calling it gone", async () => {
    open({ ...STARTED, slots: [SLOT, GONE] });
    const kept = await screen.findByRole("checkbox", { name: "Thứ 4 · 07:30–08:15 · 6A1 · Tin học" });
    expect(kept).toBeChecked();
    date("Đến ngày", "2099-04-30");
    expect(screen.queryByText(/sẽ không được lưu/)).not.toBeInTheDocument();
    save();
    await waitFor(() => expect(h.api.save).toHaveBeenCalledWith("a1", expect.objectContaining({ slotIds: ["1-PM-6", "3-AM-1"], to: "2099-04-30" })));
  });
});

describe("another person or school", () => {
  it("starts with nothing ticked and never names the previous one's lesson", async () => {
    h.api.periodOptions.mockImplementation(async ({ userId, from }) => ({
      hasSite: true,
      slots: from === "2099-02-01" ? [] : [userId === "u1" ? SLOT : { ...SLOT, className: "7B2" }],
    }));
    open();
    await pick("Nguyễn A");
    fireEvent.click(await screen.findByRole("checkbox", { name: NAME }));
    await pick("Trần B");
    const other = await screen.findByRole("checkbox", { name: "Thứ 2 · 14:00–15:30 · 7B2 · Tin học" });
    expect(other).not.toBeChecked();
    fireEvent.click(other);
    date("Từ ngày", "2099-02-01");
    expect(await screen.findByText(/sẽ không được lưu: .*7B2/)).toBeInTheDocument();
    expect(screen.queryByText(/6A1/)).not.toBeInTheDocument();
  });

  it("clears the ticks when the school changes", async () => {
    open();
    await pick("Nguyễn A");
    fireEvent.click(await screen.findByRole("checkbox", { name: NAME }));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Trường" }));
    fireEvent.click(await screen.findByRole("option", { name: "Cơ sở B" }));
    await pick("Nguyễn A");
    expect(await screen.findByRole("checkbox", { name: NAME })).not.toBeChecked();
  });
});

describe("what does not load, or is not there yet", () => {
  it("offers a retry when the people fail", async () => {
    h.api.candidates.mockRejectedValueOnce(new Error("x"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Tải lại" }));
    await pick("Nguyễn A");
  });

  it("offers a retry when the lessons fail", async () => {
    h.api.periodOptions.mockRejectedValueOnce(new Error("x"));
    open();
    await pick("Nguyễn A");
    fireEvent.click(await screen.findByRole("button", { name: "Tải lại" }));
    expect(await screen.findByRole("checkbox", { name: NAME })).toBeInTheDocument();
  });

  it("leads to the sites tab of the chosen school when it has no location", async () => {
    h.api.periodOptions.mockResolvedValue({ hasSite: false, slots: [] });
    open();
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Trường" }));
    fireEvent.click(await screen.findByRole("option", { name: "Cơ sở B" }));
    await pick("Nguyễn A");
    fireEvent.click(await screen.findByRole("button", { name: "Thêm địa điểm" }));
    expect(onAddSite).toHaveBeenCalledWith("s2");
  });
});
