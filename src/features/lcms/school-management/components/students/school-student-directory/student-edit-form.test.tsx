import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateSchoolStudent } from "@/features/lcms/school-management/api/school-management-api";
import { StudentEditForm } from "@/features/lcms/school-management/components/students/school-student-directory/student-edit-form";
import type { PartnerSchool, SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";

vi.mock("@/features/lcms/school-management/api/school-management-api", async (original) => ({
  ...(await original<typeof import("@/features/lcms/school-management/api/school-management-api")>()),
  updateSchoolStudent: vi.fn(),
}));

const school = { id: "s1", classes: [{ id: "c1", name: "9A7", grade: "9" }] } as unknown as PartnerSchool;
const student: SchoolStudent = {
  id: "st1", code: "HS1", fullName: "Dương Gia An", birthDate: "2012-03-05", grade: "9", className: "9A7",
  guardianPhone: "0901234567", subjectIds: [], status: "studying", academicClassId: "c1", version: 4,
};

function open(value: SchoolStudent) {
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudentEditForm onCancel={vi.fn()} onSaved={onSaved} onShowSuspended={vi.fn()} school={school} student={value} />
    </QueryClientProvider>,
  );
  return onSaved;
}
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

describe("StudentEditForm", () => {
  beforeEach(() => vi.mocked(updateSchoolStudent).mockReset().mockResolvedValue({} as never));

  it("suspends a student with the version it was read at", async () => {
    const onSaved = open(student);
    fireEvent.click(screen.getByRole("button", { name: "Tạm ngưng" }));
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(updateSchoolStudent).toHaveBeenCalledWith("s1", "st1", 4, expect.objectContaining({ status: "INACTIVE", birthday: undefined }));
  });

  it("puts a suspended student back, and sends no status when it did not change", async () => {
    const onSaved = open({ ...student, status: "inactive" });
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(vi.mocked(updateSchoolStudent).mock.calls[0][3].status).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Đang học" }));
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(2));
    expect(vi.mocked(updateSchoolStudent).mock.calls[1][3].status).toBe("ACTIVE");
  });

  it("does not turn a student who left into a suspended one", async () => {
    const onSaved = open({ ...student, status: "left" });
    expect(screen.queryByRole("button", { name: "Tạm ngưng" })).toBeNull();
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(vi.mocked(updateSchoolStudent).mock.calls[0][3].status).toBeUndefined();
  });

  it("does not send an empty name or a wrong phone number", () => {
    open(student);
    fireEvent.change(screen.getByLabelText(/Họ và tên/), { target: { value: " " } });
    fireEvent.change(screen.getByLabelText("Điện thoại phụ huynh"), { target: { value: "123" } });
    save();
    expect(screen.getByText("Nhập họ và tên học sinh.")).toBeTruthy();
    expect(updateSchoolStudent).not.toHaveBeenCalled();
  });
});
