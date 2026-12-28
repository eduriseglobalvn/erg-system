import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import { SchoolStudentRollActions, awaitsWithdrawalDecision } from "./school-student-roll-actions";

const api = vi.hoisted(() => ({ declineSchoolStudentWithdrawal: vi.fn(), setSchoolStudentOnRoll: vi.fn() }));
vi.mock("@/features/lcms/school-management/api/school-management-api", () => api);

const base: SchoolStudent = { id: "s1", code: "HS1", fullName: "Phan Thị An", birthDate: "", grade: "1", className: "1/1", guardianPhone: "", subjectIds: [], status: "studying" };
const report = { requestedAt: "2026-12-28T10:00:00Z", reason: "Chuyển trường", requestedBy: "Cô Lan" };

function show(student: SchoolStudent, onChanged = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SchoolStudentRollActions classId="c1" onChanged={onChanged} schoolId="school-1" student={student} />
    </QueryClientProvider>,
  );
  return onChanged;
}

describe("SchoolStudentRollActions", () => {
  beforeEach(() => {
    api.declineSchoolStudentWithdrawal.mockReset().mockResolvedValue(undefined);
    api.setSchoolStudentOnRoll.mockReset().mockResolvedValue(undefined);
  });

  it("waits for a decision only while the reported student is still studying", () => {
    expect(awaitsWithdrawalDecision({ ...base, withdrawal: report })).toBe(true);
    expect(awaitsWithdrawalDecision({ ...base, status: "inactive", withdrawal: report })).toBe(false);
    expect(awaitsWithdrawalDecision(base)).toBe(false);
  });

  it("confirms a teacher's report only after the dialog, showing who reported and why", async () => {
    const onChanged = show({ ...base, withdrawal: report });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nghỉ" }));
    expect(api.setSchoolStudentOnRoll).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("Cô Lan báo Phan Thị An (1/1) nghỉ học. Lý do: Chuyển trường");
    fireEvent.click(screen.getAllByRole("button", { name: "Xác nhận nghỉ" }).at(-1)!);
    await waitFor(() => expect(api.setSchoolStudentOnRoll).toHaveBeenCalledWith("school-1", "s1", false));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("turns a report down without taking the student off the roll", async () => {
    show({ ...base, withdrawal: report });
    fireEvent.click(screen.getByRole("button", { name: "Từ chối" }));
    await waitFor(() => expect(api.declineSchoolStudentWithdrawal).toHaveBeenCalledWith("c1", "s1"));
    expect(api.setSchoolStudentOnRoll).not.toHaveBeenCalled();
  });

  it("lets the office bring a suspended student back or confirm that they left", () => {
    show({ ...base, status: "inactive" });
    expect(screen.getByRole("button", { name: "Cho học lại" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cho nghỉ học" })).toBeTruthy();
  });

  it("offers only «Cho học lại» for a student who left", async () => {
    show({ ...base, status: "left" });
    expect(screen.queryByRole("button", { name: "Cho nghỉ học" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cho học lại" }));
    await waitFor(() => expect(api.setSchoolStudentOnRoll).toHaveBeenCalledWith("school-1", "s1", true));
  });
});
