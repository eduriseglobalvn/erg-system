import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import SchoolDetailFlowScreen from "@/features/lcms/school-management/screens/school-detail-flow-screen";

const router = vi.hoisted(() => ({ navigate: vi.fn(), searchStr: "?schoolId=s1&step=1" }));
vi.mock("@tanstack/react-router", () => ({
  useLocation: () => ({ pathname: "/admin/schools/detail", searchStr: router.searchStr }),
  useNavigate: () => router.navigate,
}));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({
    selectedSchool: {
      academicYears: [{ id: "y1", status: "CURRENT" }], classes: [], grades: [], id: "s1", name: "THCS A", schoolType: "secondary", studentCount: 0, subjects: [],
    },
  }),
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
