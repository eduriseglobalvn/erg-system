import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TodayDashboard } from "../api/timekeeping-types";
import { TodayPeopleCard } from "./today-people-card";

const mobile = vi.hoisted(() => ({ value: false }));
const remind = vi.hoisted(() => vi.fn());
vi.mock("@mui/material/useMediaQuery", () => ({ default: () => mobile.value }));
vi.mock("./use-punch-remind", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useReminderNow: () => new Date(),
  usePunchRemind: () => ({ canRemind: true, remind, isPending: () => false }),
}));
const data: TodayDashboard = { people: [
  { userId: "1", name: "Nguyễn An", schoolId: "s", status: "PRESENT", firstIn: null, lastOut: null, lateMinutes: 0 },
  { userId: "2", name: "Trần Bình", schoolId: null, status: "NOT_PUNCHED", firstIn: null, lastOut: null, lateMinutes: 0 },
  { userId: "3", name: "Lê Chi", schoolId: null, status: "LEAVE", firstIn: null, lastOut: null, lateMinutes: 0 },
] };

describe("TodayPeopleCard", () => {
  it("filters, searches without accents and shows missing times", () => {
    render(<TodayPeopleCard isToday data={data} schools={[{ id: "s", name: "Trường A" }]} />);
    expect(screen.getByRole("tab", { name: "Tất cả 3" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Không phải chấm 1" })).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("Nguyễn An")).toBeInTheDocument();
    expect(within(rows[1]).getAllByText("—").length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole("tab", { name: "Đã chấm 1" }));
    expect(screen.queryByText("Trần Bình")).not.toBeInTheDocument();
    expect(screen.getByText("Trường A")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm nhân sự"), { target: { value: "nguyen an" } });
    expect(screen.getByText("Nguyễn An")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm nhân sự"), { target: { value: "khong co" } });
    expect(screen.getByText("Không có nhân sự phù hợp.")).toBeInTheDocument();
  });
  it("says when the late arrival was approved", () => {
    const late = { name: "A", status: "PRESENT" as const, lateMinutes: 61 };
    render(<TodayPeopleCard isToday data={{ people: [{ ...late, userId: "1", lateApproved: true }, { ...late, userId: "2" }] }} schools={[]} />);
    expect(screen.getByText("61 phút, đã duyệt")).toBeInTheDocument();
    expect(screen.getByText("61 phút")).toBeInTheDocument();
  });
  it("uses bySite, tolerates a null name and reveals more results", () => {
    const people = Array.from({ length: 51 }, (_, i) => ({ userId: String(i), name: i === 0 ? null : `Người ${i}`, schoolId: "s", status: "PRESENT" as const }));
    render(<TodayPeopleCard isToday data={{ people, bySite: [{ schoolId: "s", name: "Cơ sở thật" }] }} schools={[{ id: "s", name: "Tên cũ" }]} />);
    expect(screen.getAllByText("Cơ sở thật")).toHaveLength(50);
    expect(screen.queryByText("Người 50")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xem thêm 1 người" }));
    expect(screen.getByText("Người 50")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm nhân sự"), { target: { value: " " } });
    expect(screen.queryByText("Người 50")).not.toBeInTheDocument();
  });
  it("shows five people on phones and adds twenty", () => {
    mobile.value = true;
    const people = Array.from({ length: 30 }, (_, i) => ({ userId: String(i), name: `Nhân sự ${i}`, status: "PRESENT" as const }));
    render(<TodayPeopleCard isToday data={{ people }} schools={[]} />);
    expect(screen.getByText("Nhân sự 4")).toBeInTheDocument();
    expect(screen.queryByText("Nhân sự 5")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xem thêm 20 người" }));
    expect(screen.getByText("Nhân sự 24")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Xem thêm 5 người" })).toBeInTheDocument();
    mobile.value = false;
  });
  it("hides without people and uses cards on phones", () => {
    const view = render(<TodayPeopleCard isToday data={{}} schools={[]} />);
    expect(screen.queryByText("Danh sách chấm công")).not.toBeInTheDocument();
    mobile.value = true;
    view.rerender(<TodayPeopleCard isToday data={data} schools={[]} />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Trần Bình")).toBeInTheDocument();
    mobile.value = false;
  });
});

const notPunched = (userId: string, name: string, extra: object) => ({ userId, name, status: "NOT_PUNCHED" as const, ...extra });
const ROSTER: TodayDashboard = {
  people: [
    notPunched("a", "Cô A", { canRemind: true, periodNote: "SOON" }),
    notPunched("b", "Thầy B", { canRemind: true, periodNote: "TODAY" }),
    notPunched("c", "Chị C", { canRemind: true, periodNote: "NONE" }),
    notPunched("d", "Anh D", { canRemind: false, periodNote: null }),
    { userId: "e", name: "Bác E", status: "PRESENT", canRemind: false },
  ],
  reminders: [{ userId: "c", at: new Date(Date.now() - 5 * 60_000).toISOString() }],
};

describe.each([["table", false], ["phone cards", true]])("TodayPeopleCard reminders (%s)", (_, phone) => {
  const show = (props: { isToday: boolean; data?: TodayDashboard }) => {
    mobile.value = phone;
    const client = new QueryClient();
    render(<QueryClientProvider client={client}><TodayPeopleCard data={props.data ?? ROSTER} isToday={props.isToday} schools={[]} /></QueryClientProvider>);
    mobile.value = false;
  };

  it("says each person's lesson note and offers Nhắc to whoever can be reminded", () => {
    show({ isToday: true });
    expect(screen.getByText("Có tiết trong 30 phút tới · chưa chấm công")).toBeInTheDocument();
    expect(screen.getByText("Hôm nay có tiết · chưa chấm công")).toBeInTheDocument();
    expect(screen.getByText("Hôm nay không có tiết · chưa chấm công")).toBeInTheDocument();
    expect(screen.getByText("Chưa chấm công")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nhắc Cô A" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nhắc lại Chị C" })).toBeInTheDocument();
    expect(screen.getByText("Đã nhắc 1 lần · 5 phút trước")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Anh D|Bác E/ })).not.toBeInTheDocument();
  });

  it("reminds the person on the row pressed", () => {
    show({ isToday: true });
    fireEvent.click(screen.getByRole("button", { name: "Nhắc Cô A" }));
    expect(remind).toHaveBeenLastCalledWith("a", "Cô A");
  });

  it("has no button and no 'Đã nhắc … trước' line on a past day", () => {
    show({ isToday: false });
    expect(screen.queryByText(/Đã nhắc/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Nhắc/ })).not.toBeInTheDocument();
  });

  it("copes with a backend that sends neither reminders nor canRemind", () => {
    show({ isToday: true, data: { people: [notPunched("a", "Cô A", {})] } });
    expect(screen.getByText("Chưa chấm công")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Nhắc/ })).not.toBeInTheDocument();
  });
});
