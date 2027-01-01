import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import SchoolClassTeachersScreen from "@/features/lcms/school-management/screens/school-class-teachers-screen";

const hook = vi.hoisted(() => ({ clear: { isPending: false, mutateAsync: vi.fn() }, search: "", selectSchool: vi.fn() }));
const viewer = vi.hoisted(() => ({ readOnly: false }));
// A partner school's principal, as the server answers them; null = no answer, every button stays.
vi.mock("@/platform/auth/access/my-access", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/platform/auth/access/my-access")>();
  const { viewOnlySchoolAccess } = await import("@/test/fixtures/my-access-fixtures");
  return { ...real, useMyAccess: () => real.createMyAccessView(viewer.readOnly ? viewOnlySchoolAccess : null, {}) };
});
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  useLocation: ({ select }: { select: (location: { searchStr: string }) => unknown }) => select({ searchStr: hook.search }),
}));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({
    schools: [{ classCount: 3, id: "s1", name: "THCS A", status: "active" }, { classCount: 2, id: "s2", name: "THCS B", status: "active" }],
    selectSchool: hook.selectSchool,
    selectedSchool: { classes: [{ id: "c10", name: "6/10" }, { id: "c2", name: "6/2" }, { id: "c1", name: "6/1" }], id: "s1", name: "THCS A" },
  }),
}));
vi.mock("@/features/lcms/admin-shell-context", () => ({ useAdminShellModel: () => ({ canAccess: () => true }) }));
vi.mock("@/features/lcms/school-management/monitoring/training-monitor-api", () => ({ trainingMonitorQuery: () => ({ queryFn: () => null, queryKey: ["monitor"] }) }));
vi.mock("@/features/lcms/school-management/components/setup/school-class-teachers-dialog", () => ({
  SchoolClassTeachersDialog: ({ initialTeacherId, schoolId }: { initialTeacherId?: string; schoolId: string }) => <div role="dialog">{`${initialTeacherId}@${schoolId}`}</div>,
}));
vi.mock("@/features/lcms/school-management/hooks/use-school-class-teachers", () => ({
  useSchoolClassTeachers: () => ({
    clear: hook.clear,
    query: { isPending: false, data: {
      assignments: [{ classId: "c1", teacherUserId: "u-an", teacherName: "Thầy An" }],
      candidates: [{ id: "u-lan", fullName: "Cô Lan" }, { id: "u-an", fullName: "Thầy An" }],
      teacherSchools: [
        { teacherUserId: "u-lan", schoolId: "s2", schoolName: "THCS B", classNames: ["9A1", "9A2"] },
        { teacherUserId: "u-an", schoolId: "s1", schoolName: "THCS A", classNames: ["6A"] },
        { teacherUserId: "u-lan", schoolId: "s1", schoolName: "THCS A", classNames: ["7A"] },
      ],
    } },
  }),
}));

beforeEach(() => { vi.clearAllMocks(); hook.search = ""; viewer.readOnly = false; });

const show = () => render(<SchoolClassTeachersScreen />, { wrapper: ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider> });
/** Each row as teacher and their schools with classes. */
const listed = () => screen.getAllByRole("row").slice(1).map((row) => [...row.querySelectorAll("td")].slice(0, 2).map((cell) => cell.textContent).join(" | "));
const menu = (teacher: string, item: string) => {
  fireEvent.click(screen.getByRole("button", { name: `Thao tác với ${teacher}` }));
  fireEvent.click(screen.getByRole("menuitem", { name: item }));
};

it("opens narrowed to the linked school", () => {
  hook.search = "?schoolId=s1";
  show();
  expect(listed()).toEqual(["Cô Lan | THCS A 7A", "Thầy An | THCS A 6A"]);
  expect(screen.getByText("1 trên 3 lớp đã có giáo viên · 2 giáo viên")).toBeInTheDocument();
});

it("lists every teacher once with their schools and takes one off a school", async () => {
  show();
  expect(listed()).toEqual(["Cô Lan | THCS A 7ATHCS B 9A1, 9A2", "Thầy An | THCS A 6A"]);

  menu("Cô Lan", "Gỡ khỏi trường: THCS B");
  expect(screen.getByText("Cô Lan sẽ không còn phụ trách lớp 9A1, 9A2 của THCS B.")).toBeInTheDocument();
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Gỡ khỏi trường" }));
  await waitFor(() => expect(hook.clear.mutateAsync).toHaveBeenCalledWith({ schoolId: "s2", teacherUserId: "u-lan" }));
});

it("opens a teacher's classes in that school", () => {
  show();
  menu("Cô Lan", "Sửa lớp: THCS B");
  expect(hook.selectSchool).toHaveBeenCalledWith("s2");
  expect(screen.getByRole("dialog").textContent).toBe("u-lan@s1"); // the mock context keeps s1 selected
});

it("finds a teacher by name, with or without accents", () => {
  show();
  fireEvent.change(screen.getByLabelText("Tìm giáo viên"), { target: { value: "THAY" } });
  expect(listed()).toEqual(["Thầy An | THCS A 6A"]);
  fireEvent.change(screen.getByLabelText("Tìm giáo viên"), { target: { value: "zzz" } });
  expect(screen.getByText("Không có giáo viên nào khớp.")).toBeInTheDocument();
});

it("lists the teachers for a viewer without any way to change them", () => {
  viewer.readOnly = true;
  show();
  expect(listed()).toHaveLength(2);
  expect(screen.queryByRole("button", { name: "Gán giáo viên" })).toBeNull();
  expect(screen.queryByRole("button", { name: /Thao tác với/ })).toBeNull();
});
