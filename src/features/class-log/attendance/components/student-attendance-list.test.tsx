import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { LessonLogPeriod } from "../attendance-model";
import { groupPeriods } from "../attendance-model";
import { PeriodRail } from "./period-rail";
import { StudentAttendanceList } from "./student-attendance-list";

// The given name once had its own column, which shrank to 0px beside the sidebar at 1536px.
it("keeps the family and given name in one wrapping text", () => {
  const onMark = vi.fn();
  render(<StudentAttendanceList activeStudentId={null} marks={{}} onActive={vi.fn()} onKeyDown={vi.fn()} onMark={onMark} students={[{ id: "s1", name: "Công Tằng Tôn Nữ Quỳnh Anh" }]} />);

  const name = screen.getByText("Anh").parentElement!;
  expect(name).toHaveTextContent("Công Tằng Tôn Nữ Quỳnh Anh");
  expect(name).not.toHaveStyle({ whiteSpace: "nowrap" });
  expect(screen.getByRole("radio", { name: "Công Tằng Tôn Nữ Quỳnh Anh: Có mặt" })).toBeChecked();

  fireEvent.click(screen.getByRole("radio", { name: "Công Tằng Tôn Nữ Quỳnh Anh: Vắng P" }));
  expect(onMark).toHaveBeenCalledWith("s1", "absentExcused");
});

it("marks only lessons that are upcoming, behind the plan or unsaved", () => {
  const period = (periodNo: number, className: string, more: Partial<LessonLogPeriod> = {}): LessonLogPeriod => ({
    absentees: [], actualPeriod: 2, classId: className, className, comment: null, date: "2026-12-29", eventId: className, happened: true, late: false,
    lessonTitle: null, periodNo, ppctPeriod: 2, status: "PENDING", subjectName: "IC3", version: 0, ...more,
  });
  const groups = groupPeriods([period(1, "9A5"), period(3, "9A3", { ppctPeriod: 4 }), period(5, "8A2", { happened: false })]);
  const onSelect = vi.fn();
  render(<PeriodRail dirty groups={groups} onSelect={onSelect} selectedKey={groups[0].key} />);

  const [current, behind, upcoming] = screen.getAllByRole("button");
  expect(current).toHaveAttribute("aria-current", "true");
  expect(current).toContainElement(screen.getByRole("img", { name: "Chưa lưu" }));
  expect(behind).toHaveTextContent("9A3Tiết 3chậm 2 tiết");
  expect(upcoming).toContainElement(screen.getByTitle("Sắp tới"));

  fireEvent.click(behind);
  expect(onSelect).toHaveBeenCalledWith(groups[1].key);
});
