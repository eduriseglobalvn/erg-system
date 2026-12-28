import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TodayDashboard } from "../api/timekeeping-types";
import { TodayPeopleCard } from "./today-people-card";

const mobile = vi.hoisted(() => ({ value: false }));
vi.mock("@mui/material/useMediaQuery", () => ({ default: () => mobile.value }));
const data: TodayDashboard = { people: [
  { userId: "1", name: "Nguyễn An", schoolId: "s", status: "PRESENT", firstIn: null, lastOut: null, lateMinutes: 0 },
  { userId: "2", name: "Trần Bình", schoolId: null, status: "NOT_PUNCHED", firstIn: null, lastOut: null, lateMinutes: 0 },
  { userId: "3", name: "Lê Chi", schoolId: null, status: "LEAVE", firstIn: null, lastOut: null, lateMinutes: 0 },
] };

describe("TodayPeopleCard", () => {
  it("filters, searches without accents and shows missing times", () => {
    render(<TodayPeopleCard data={data} schools={[{ id: "s", name: "Trường A" }]} />);
    expect(screen.getByRole("tab", { name: /Tất cả 3/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Không phải chấm 1/ })).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("Nguyễn An")).toBeInTheDocument();
    expect(within(rows[1]).getAllByText("—").length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole("tab", { name: /Đã chấm 1/ }));
    expect(screen.queryByText("Trần Bình")).not.toBeInTheDocument();
    expect(screen.getByText("Trường A")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm nhân sự"), { target: { value: "nguyen an" } });
    expect(screen.getByText("Nguyễn An")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm nhân sự"), { target: { value: "khong co" } });
    expect(screen.getByText("Không có nhân sự phù hợp.")).toBeInTheDocument();
  });
  it("uses bySite, tolerates a null name and reveals more results", () => {
    const people = Array.from({ length: 51 }, (_, i) => ({ userId: String(i), name: i === 0 ? null : `Người ${i}`, schoolId: "s", status: "PRESENT" as const }));
    render(<TodayPeopleCard data={{ people, bySite: [{ schoolId: "s", name: "Cơ sở thật" }] }} schools={[{ id: "s", name: "Tên cũ" }]} />);
    expect(screen.getAllByText("Cơ sở thật")).toHaveLength(50);
    expect(screen.queryByText("Người 50")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xem thêm" }));
    expect(screen.getByText("Người 50")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm nhân sự"), { target: { value: " " } });
    expect(screen.queryByText("Người 50")).not.toBeInTheDocument();
  });
  it("hides without people and uses cards on phones", () => {
    const view = render(<TodayPeopleCard data={{}} schools={[]} />);
    expect(screen.queryByText("Danh sách chấm công")).not.toBeInTheDocument();
    mobile.value = true;
    view.rerender(<TodayPeopleCard data={data} schools={[]} />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Trần Bình")).toBeInTheDocument();
    mobile.value = false;
  });
});
