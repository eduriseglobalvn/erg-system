import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import SchoolDetailFlowScreen from "@/features/lcms/school-management/screens/school-detail-flow-screen";

const router = vi.hoisted(() => ({ navigate: vi.fn(), searchStr: "?schoolId=s1&step=1", school: {} as Record<string, unknown> }));
const unfinished = { academicYears: [{ id: "y1", status: "CURRENT" }], classes: [], grades: [], id: "s1", name: "THCS A", schoolType: "secondary", studentCount: 0, subjects: [] };
const ready = { ...unfinished, academicYear: "2026–2027", address: "12 Lê Lợi", classes: [{ id: "c1", name: "6/1", grade: "6" }], grades: ["6"], studentCount: 30, subjects: [{ id: "sub" }] };
beforeEach(() => { vi.clearAllMocks(); router.searchStr = "?schoolId=s1&step=1"; router.school = unfinished; });
vi.mock("@tanstack/react-router", () => ({
  useLocation: () => ({ pathname: "/admin/schools/detail", searchStr: router.searchStr }),
  useNavigate: () => router.navigate,
}));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({ selectedSchool: router.school }),
}));
vi.mock("@/features/lcms/school-management/components/school-page-shell", () => ({
  SchoolPageShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/features/lcms/school-management/components/school-archive-action", () => ({ SchoolArchiveAction: () => null }));
vi.mock("@/features/lcms/school-management/components/setup/school-academic-year-step", () => ({ SchoolAcademicYearStep: () => <div>year step</div> }));
vi.mock("@/features/lcms/school-management/components/setup/school-information-step", () => ({ SchoolInformationStep: () => <div>information step</div> }));
vi.mock("@/features/lcms/school-management/components/setup/school-structure-step", () => ({ SchoolStructureStep: () => null }));
vi.mock("@/features/lcms/school-management/components/setup/school-students-step", () => ({ SchoolStudentsStep: () => null }));
vi.mock("@/features/lcms/school-management/components/setup/school-curriculum-step", () => ({ SchoolCurriculumStep: () => null }));
vi.mock("@/features/lcms/school-management/components/setup/school-review-step", () => ({ SchoolReviewStep: () => null }));

it("gives the academic year its own second step and counts it in the progress", () => {
  render(<SchoolDetailFlowScreen />);
  expect(screen.getByText("year step")).toBeInTheDocument();
  expect(screen.queryByText("information step")).not.toBeInTheDocument();
  const steps = [...document.querySelectorAll(".MuiStep-root")].map((step) => step.querySelector("p")?.textContent);
  expect(steps).toEqual(["Thông tin & loại hình", "Năm học", "Cơ cấu đào tạo", "Danh sách học sinh", "Môn học & ghi danh", "Rà soát & hoàn tất"]);
  expect(document.querySelectorAll(".MuiStep-root")[1].querySelector("[aria-current=step]")).not.toBeNull();
  // name + current year are done; structure, learners, subjects and review are not
  expect(screen.getByText("Tiến độ thiết lập: 2/6")).toBeInTheDocument();
});

it("opens a fully set-up school on a summary and the wizard only from an edit", () => {
  router.school = ready;
  router.searchStr = "?schoolId=s1";
  render(<SchoolDetailFlowScreen />);
  expect(screen.getByRole("list", { name: "Tóm tắt thiết lập" }).textContent).toContain("Cơ cấu đào tạo1 khối · 1 lớp học");
  expect(document.querySelector(".MuiStepper-root")).toBeNull();
  expect(screen.queryByText("information step")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Sửa Năm học" }));
  expect(router.navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1&step=1" });
});

it("keeps the wizard for a set-up school when a step is named, with a way back to the summary", () => {
  router.school = ready;
  render(<SchoolDetailFlowScreen />);
  expect(screen.getByText("year step")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Xem tổng quan" }));
  expect(router.navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1" });
});
