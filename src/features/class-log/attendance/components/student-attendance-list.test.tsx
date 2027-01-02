import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { LessonLogPeriod } from "../attendance-model";
import { groupPeriods } from "../attendance-model";
import { PeriodRail } from "./period-rail";
import { StudentAttendanceList } from "./student-attendance-list";

// The given name once had its own column, which shrank to 0px beside the sidebar at 1536px.
it("shows the whole name, free to wrap, and a radio per mark", () => {
  const onMark = vi.fn();
  const students = [{ id: "s1", name: "Công Tằng Tôn Nữ Quỳnh Anh" }];
  render(<StudentAttendanceList activeStudentId={null} marks={{}} onActive={vi.fn()} onKeyDown={vi.fn()} onMark={onMark} roster={students} students={students} />);

  for (const part of ["Công Tằng Tôn Nữ Quỳnh", "Anh"]) expect(screen.getByText(part)).not.toHaveStyle({ whiteSpace: "nowrap" });
  expect(screen.getByRole("radio", { name: "Công Tằng Tôn Nữ Quỳnh Anh: Có mặt" })).toBeChecked();

  fireEvent.click(screen.getByRole("radio", { name: "Công Tằng Tôn Nữ Quỳnh Anh: Vắng P" }));
  expect(onMark).toHaveBeenCalledWith("s1", "absentExcused");
});

it("shows the marks of a locked lesson without letting them change", () => {
  const students = [{ id: "s1", name: "Lê An" }];
  render(<StudentAttendanceList activeStudentId={null} disabled marks={{ s1: "late" }} onActive={vi.fn()} onKeyDown={vi.fn()} onMark={vi.fn()} roster={students} students={students} />);
  expect(screen.getByRole("radio", { name: "Lê An: Muộn" })).toBeChecked();
  for (const button of screen.getAllByRole("radio")) expect(button).toBeDisabled();
});

it("keeps a pupil's class number when a search hides the others", () => {
  const roster = ["An", "Bình", "Châu"].map((given) => ({ id: given, name: `Lê ${given}` }));
  render(<StudentAttendanceList activeStudentId={null} marks={{}} onActive={vi.fn()} onKeyDown={vi.fn()} onMark={vi.fn()} roster={roster} students={[roster[2]]} />);
  expect(screen.getByText("3")).toBeInTheDocument();
  expect(screen.queryByText("1")).toBeNull();
});

it("says where each lesson stands, and adds behind the plan or unsaved only when true", () => {
  const period = (periodNo: number, className: string, more: Partial<LessonLogPeriod> = {}): LessonLogPeriod => ({
    absentees: [], actualPeriod: 2, classId: className, className, comment: null, date: "2026-12-29", eventId: className, happened: true, late: false,
    lessonTitle: null, periodNo, ppctPeriod: 2, status: "PENDING", subjectName: "IC3", version: 0, ...more,
  });
  const groups = groupPeriods([period(1, "9A5"), period(3, "9A3", { ppctPeriod: 4 }), period(5, "8A2", { happened: false }), period(7, "8A4", { happened: false, started: true })]);
  const onSelect = vi.fn();
  render(<PeriodRail dirty groups={groups} onSelect={onSelect} selectedKey={groups[0].key} />);

  const [current, behind, upcoming, running] = screen.getAllByRole("button");
  expect(current).toHaveAttribute("aria-current", "true");
  expect(current).toContainElement(screen.getByRole("img", { name: "Chưa lưu" }));
  expect(behind).toHaveTextContent("Tiết 3 · 9A3Đã dạychậm 2 tiết");
  expect(current).toHaveTextContent(/^Tiết 1 · 9A5Đã dạy$/);
  expect(upcoming).toHaveTextContent("Chưa tới giờ");
  expect(running).toHaveTextContent("Đang dạy");

  fireEvent.click(behind);
  expect(onSelect).toHaveBeenCalledWith(groups[1].key);
});
