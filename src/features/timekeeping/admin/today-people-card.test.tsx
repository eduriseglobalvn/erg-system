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
    expect(screen.getByText("Tất cả (3)")).toBeInTheDocument();
    expect(screen.getByText("Không phải chấm (1)")).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("Trần Bình")).toBeInTheDocument();
    expect(within(rows[1]).getAllByText("—").length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole("button", { name: "Đã chấm (1)" }));
    expect(screen.queryByText("Trần Bình")).not.toBeInTheDocument();
    expect(screen.getByText("Trường A")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm nhân sự"), { target: { value: "nguyen an" } });
    expect(screen.getByText("Nguyễn An")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm nhân sự"), { target: { value: "khong co" } });
    expect(screen.getByText("Không có nhân sự phù hợp.")).toBeInTheDocument();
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
