import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import SchoolDetailFlowScreen from "@/features/lcms/school-management/screens/school-detail-flow-screen";

const mocks = vi.hoisted(() => ({
  assignments: [] as unknown[], canAccess: (_path: string) => true, dialog: vi.fn(), guard: null as ((go: () => void) => void) | null,
  navigate: vi.fn(), school: {} as Record<string, unknown>, searchStr: "", waiting: 0,
}));
const viewer = vi.hoisted(() => ({ readOnly: false }));
// A partner school's principal, as the server answers them; null = no answer, every button stays.
vi.mock("@/platform/auth/access/my-access", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/platform/auth/access/my-access")>();
  const { viewOnlySchoolAccess } = await import("@/test/fixtures/my-access-fixtures");
  return { ...real, useMyAccess: () => real.createMyAccessView(viewer.readOnly ? viewOnlySchoolAccess : null, {}) };
});
const unfinished = { academicYears: [{ endYear: 2027, id: "y1", startYear: 2026, status: "CURRENT" }], classes: [], grades: [], id: "s1", name: "THCS A", permissions: { canManageClasses: true }, schoolType: "secondary", status: "onboarding", studentCount: 0, subjects: [] };
const ready = {
  ...unfinished, academicYear: "2026–2027", classes: [{ grade: "6", id: "c1", name: "6/1", studentCount: 30 }, { grade: "6", id: "c2", name: "6/2", studentCount: 25 }],
  grades: ["6"], status: "active", studentCount: 55, studentStats: { assigned: 55, atRisk: 0, profileComplete: 55, studying: 55, total: 55 }, subjects: [{ id: "sub", name: "Tin học" }],
};
const teach = (classId: string) => ({ classId, teacherName: "Thầy An", teacherUserId: "u1" });

vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ searchStr: mocks.searchStr }), useNavigate: () => mocks.navigate }));
vi.mock("@/features/lcms/admin-shell-context", () => ({ useAdminShellModel: () => ({ canAccess: mocks.canAccess }) }));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({ useSchoolManagementContext: () => ({ schools: [mocks.school], selectedSchool: mocks.school }) }));
vi.mock("@/features/lcms/school-management/components/setup/use-school-setup-dialogs", () => ({ useSchoolSetupDialogs: () => ({ dialogs: null, openDialog: mocks.dialog }) }));
vi.mock("@/features/lcms/school-management/hooks/use-student-accounts-download", () => ({ useStudentAccountsDownload: () => ({ downloadAccounts: vi.fn(), exporting: false }) }));
vi.mock("@/features/lcms/school-management/hooks/use-school-class-teachers", () => ({ useSchoolClassTeachers: () => ({ query: { data: { assignments: mocks.assignments } } }) }));
vi.mock("@/features/lcms/school-management/hooks/use-school-students", () => ({ useSchoolStudents: () => ({ data: { totalItems: mocks.waiting } }) }));
vi.mock("@/features/lcms/school-management/components/school-archive-action", () => ({ SchoolArchiveAction: () => <button>archive</button> }));
vi.mock("@/features/lcms/school-management/components/school-academic-year-panel", () => ({ SchoolAcademicYearPanel: () => <div>year step</div> }));
vi.mock("@/features/lcms/school-management/components/setup/school-information-step", async () => {
  const { useEffect } = await import("react");
  return { SchoolInformationStep: ({ onLeaveGuard }: { onLeaveGuard: (guard: unknown) => void }) => { useEffect(() => { onLeaveGuard(mocks.guard); }, [onLeaveGuard]); return <div>information step</div>; } };
});
vi.mock("@/features/lcms/school-management/components/setup/school-structure-step", () => ({ SchoolStructureStep: () => <div>class step</div> }));
vi.mock("@/features/lcms/school-management/components/setup/school-students-step", () => ({ SchoolStudentsStep: ({ initialStatus }: { initialStatus?: string }) => <div>{`students ${initialStatus}`}</div>, studentsStepStatus: (value: string | null) => value ?? undefined }));
vi.mock("@/features/lcms/school-management/components/setup/school-curriculum-step", () => ({ SchoolCurriculumStep: () => null }));
vi.mock("@/features/ams/schools/school-assets-card", () => ({ SchoolAssetsCard: () => null }));

const open = (searchStr = "?schoolId=s1") => { mocks.searchStr = searchStr; return render(<SchoolDetailFlowScreen />); };
const tabs = () => screen.getAllByRole("tab").map((tab) => tab.textContent);
const selectedTab = () => screen.getByRole("tab", { selected: true }).textContent;
const todos = () => within(screen.getByRole("heading", { name: "Việc cần làm" }).closest("section")!);

beforeEach(() => { vi.clearAllMocks(); mocks.school = ready; mocks.assignments = [teach("c1"), teach("c2")]; mocks.guard = null; mocks.waiting = 0; viewer.readOnly = false; });

it("opens on the overview: sections as tabs with their counts, and nothing left to do", () => {
  const { container } = open();
  expect(tabs()).toEqual(["Tổng quan", "Lớp học2", "Học sinh55", "Giáo viên1", "Môn học1", "Năm học", "Thông tin"]);
  expect(selectedTab()).toBe("Tổng quan");
  expect(todos().getByText("Không còn việc nào.")).toBeInTheDocument();
  expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(1);
});

it("lists what is left to do, each with the way to do it", () => {
  mocks.assignments = [teach("c1")];
  mocks.waiting = 2;
  mocks.school = { ...ready, studentStats: { ...ready.studentStats, assigned: 50 } };
  open();
  fireEvent.click(todos().getByRole("button", { name: "Phân công" }));
  expect(mocks.dialog).toHaveBeenCalledWith({ kind: "teachers" });
  expect(todos().getByText("6/2")).toBeInTheDocument();
  expect(todos().getByText("5 học sinh chưa xếp môn")).toBeInTheDocument();
  fireEvent.click(todos().getByRole("button", { name: "Duyệt" }));
  expect(mocks.navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1&step=3&status=withdrawal" });
});

it("starts a new school with its classes", () => {
  mocks.school = unfinished;
  mocks.assignments = [];
  open();
  fireEvent.click(todos().getByRole("button", { name: "Thêm lớp" }));
  expect(mocks.dialog).toHaveBeenCalledWith({ kind: "classes" });
  expect(screen.getByRole("button", { name: "Nhập học sinh" })).toBeDisabled();
});

it("keeps the links of the former steps working", () => {
  expect(open("?schoolId=s1&step=1").container.textContent).toContain("year step");
  fireEvent.click(screen.getByRole("tab", { name: "Tổng quan" }));
  expect(mocks.navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1&step=overview" });
});

it("reads the former review step as the overview, and a status with the student step", () => {
  const { unmount } = open("?schoolId=s1&step=5"); // "Rà soát & hoàn tất"
  expect(selectedTab()).toBe("Tổng quan");
  unmount();
  open("?schoolId=s1&step=3&status=unplaced");
  expect(screen.getByText("students unplaced")).toBeInTheDocument();
});

it("asks the section on screen before leaving it", () => {
  mocks.guard = vi.fn();
  open("?schoolId=s1&step=0");
  fireEvent.click(screen.getByRole("tab", { name: /Lớp học/ }));
  expect(mocks.guard).toHaveBeenCalledTimes(1);
  expect(mocks.navigate).not.toHaveBeenCalled();
});

it("offers only the restore action on an archived school", () => {
  mocks.school = { ...ready, status: "archived" };
  open();
  expect(screen.getByRole("button", { name: "archive" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Thêm lớp" })).not.toBeInTheDocument();
});

it("says nothing about teachers when the session may not read who teaches", () => {
  mocks.school = { ...ready, permissions: { canManageClasses: false } };
  open();
  expect(tabs()).not.toContain("Giáo viên1");
});

it("shows a viewer the figures, no write button and no to-do they cannot do", () => {
  viewer.readOnly = true;
  mocks.assignments = [teach("c1")];
  mocks.waiting = 2;
  open();
  expect(screen.getByText("THCS A")).toBeInTheDocument();
  for (const name of ["Thêm lớp", "Tải tài khoản", "Nhập học sinh"]) expect(screen.queryByRole("button", { name })).toBeNull();
  expect(todos().getByText("Không còn việc nào.")).toBeInTheDocument();
});

it("offers to arrange lessons only to people who may edit the timetable", () => {
  mocks.school = { ...ready, classCount: 2, scheduledClassCount: 0 };
  const { unmount } = open();
  expect(todos().getByRole("button", { name: "Xếp lịch" })).toBeInTheDocument();
  unmount();
  viewer.readOnly = true;
  open();
  expect(todos().queryByRole("button", { name: "Xếp lịch" })).not.toBeInTheDocument();
  expect(todos().getByRole("button", { name: "Xem lớp" })).toBeInTheDocument();
});
