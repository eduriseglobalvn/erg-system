import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { TeachingCalendarEvent } from "@/features/teaching-calendar/api/teaching-calendar-workspace-types";
import { EventDetails } from "./event-popover";

vi.mock("../bulk-delete/batch-delete-dialog", () => ({ BatchDeleteDialog: () => null }));

const event = {
  batchId: "b1", className: "6/1", date: "2026-12-30", endTime: "08:15", id: "e1", periodStart: 1, schoolName: "THCS A",
  startTime: "07:30", status: "PUBLISHED", teachers: [{ displayName: "Cô Lan", role: "MAIN", userId: "u1" }],
} as unknown as TeachingCalendarEvent;
const show = (allowed: boolean, canChange = allowed) => render(<EventDetails canChange={canChange} canDelete={allowed} canEdit={allowed} conflicts={[]} event={event} onClose={vi.fn()} onDelete={vi.fn()} onOpenSchedule={vi.fn()} />);

it("lets whoever lays out the timetable change a lesson", () => {
  show(true);
  for (const name of ["Sửa", "Nhân bản", "Xoá", "Đổi giáo viên", "Dời tiết"]) expect(screen.getByRole("button", { name })).toBeInTheDocument();
});

it("keeps copy and delete for someone who may not change a published lesson", () => {
  show(true, false);
  for (const name of ["Nhân bản", "Xoá"]) expect(screen.getByRole("button", { name })).toBeInTheDocument();
  for (const name of ["Sửa", "Đổi giáo viên", "Dời tiết"]) expect(screen.queryByRole("button", { name })).toBeNull();
});

it("shows a viewer the lesson and nothing to press but close", () => {
  show(false);
  expect(screen.getByText("Cô Lan")).toBeInTheDocument();
  expect(screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual(["Đóng"]);
});
