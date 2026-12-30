import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { StudentDashboardBottomDock } from "@/features/elearning/student-dashboard/components/student-dashboard-bottom-dock";
import { viCopy } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace.copy";
import { StudentPracticeCard, StudentWorkSwitch } from "@/features/elearning/student-dashboard/components/student-work-switch";

it("switches between Bài tập and Tự ôn, and shows on those two pages only", () => {
  const onPageChange = vi.fn();
  const { rerender } = render(<StudentWorkSwitch page="assignments" onPageChange={onPageChange} />);
  fireEvent.click(screen.getByRole("tab", { name: "Tự ôn" }));
  expect(onPageChange).toHaveBeenLastCalledWith("practice");
  rerender(<StudentWorkSwitch page="practice" onPageChange={onPageChange} />);
  expect(screen.getByRole("tab", { name: "Tự ôn" })).toHaveAttribute("aria-selected", "true");
  fireEvent.click(screen.getByRole("tab", { name: "Bài tập" }));
  expect(onPageChange).toHaveBeenLastCalledWith("assignments");
  rerender(<StudentWorkSwitch page="overview" onPageChange={onPageChange} />);
  expect(screen.queryByRole("tab")).toBeNull();
});

it("keeps the Bài tập dock tab lit on Tự ôn", () => {
  render(<StudentDashboardBottomDock activePage="practice" items={viCopy.navItems} onPageChange={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Bài tập" })).toHaveAttribute("aria-current", "page");
});

it("opens Tự ôn from the overview card", () => {
  const onOpen = vi.fn();
  render(<StudentPracticeCard onOpen={onOpen} />);
  fireEvent.click(screen.getByRole("button", { name: /Tự ôn/ }));
  expect(onOpen).toHaveBeenCalledOnce();
});
