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

const tabs = () => screen.getAllByRole("tab").map((tab) => tab.textContent);
const selectedTab = () => screen.getByRole("tab", { selected: true }).textContent;

it("shows the sections as tabs, the overview first, each with its state and count", () => {
  router.school = ready;
  render(<SchoolDetailFlowScreen />);
  expect(tabs()).toEqual(["Tổng quan", "Thông tin", "Năm học", "Lớp học1", "Học sinh30", "Môn học1"]);
  expect(selectedTab()).toBe("Năm học");
  expect(screen.getByText("year step")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Học sinh: đã xong" })).toBeInTheDocument();
});

it("opens a school still being set up on the first section that lacks data", () => {
  router.searchStr = "?schoolId=s1";
  render(<SchoolDetailFlowScreen />);
  // name + current year are done; classes come next
  expect(selectedTab()).toBe("Lớp học");
  expect(screen.getByRole("tab", { name: "Lớp học: cần bổ sung" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Tiếp theo: Học sinh" }));
  expect(router.navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1&step=3" });
});

it("opens a fully set-up school on the overview, and a row opens its section", () => {
  router.school = ready;
  router.searchStr = "?schoolId=s1";
  render(<SchoolDetailFlowScreen />);
  expect(selectedTab()).toBe("Tổng quan");
  expect(screen.getByRole("list", { name: "Tóm tắt thiết lập" }).textContent).toContain("Lớp học1 khối · 1 lớp học");
  expect(screen.getByText("Trường đã sẵn sàng vận hành")).toBeInTheDocument();
  expect(screen.queryByText("information step")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Mở Năm học" }));
  expect(router.navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1&step=1" });
});

it("lists what is missing on the overview of an unfinished school and continues with it", () => {
  router.searchStr = "?schoolId=s1&step=overview";
  render(<SchoolDetailFlowScreen />);
  expect(screen.getByText("Đã xong 2/5 phần thiết lập")).toBeInTheDocument();
  expect(screen.getByText("Còn thiếu: Lớp học, Học sinh, Môn học.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Tiếp tục: Lớp học" }));
  expect(router.navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1&step=2" });
});

it("goes back to the overview from a section, and keeps the old review link working", () => {
  router.school = ready;
  const { unmount } = render(<SchoolDetailFlowScreen />);
  fireEvent.click(screen.getByRole("tab", { name: "Tổng quan" }));
  expect(router.navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1&step=overview" });
  unmount();

  router.searchStr = "?schoolId=s1&step=5"; // the former "Rà soát & hoàn tất" step
  render(<SchoolDetailFlowScreen />);
  expect(selectedTab()).toBe("Tổng quan");
});
