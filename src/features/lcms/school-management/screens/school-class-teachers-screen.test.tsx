import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import SchoolClassTeachersScreen from "@/features/lcms/school-management/screens/school-class-teachers-screen";

const hook = vi.hoisted(() => ({ clear: { isPending: false, mutateAsync: vi.fn() }, search: "", selectSchool: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useLocation: ({ select }: { select: (location: { searchStr: string }) => unknown }) => select({ searchStr: hook.search }),
}));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({
    schools: [{ id: "s1", name: "THCS A" }],
    selectSchool: hook.selectSchool,
    selectedSchool: { classes: [{ id: "c10", name: "6/10" }, { id: "c2", name: "6/2" }, { id: "c1", name: "6/1" }], id: "s1", name: "THCS A" },
  }),
}));
vi.mock("@/features/lcms/school-management/components/school-page-shell", () => ({
  SchoolPageShell: ({ action, children }: { action: React.ReactNode; children: React.ReactNode }) => <div>{action}{children}</div>,
}));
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

beforeEach(() => { vi.clearAllMocks(); hook.search = ""; });

/** Each row as teacher, school, classes; the first cell also holds the phone line, so the name is read on its own. */
const listed = () => screen.getAllByRole("row").slice(1).map((row) => [row.querySelector("td > span"), ...[...row.querySelectorAll("td")].slice(1, 3)].map((cell) => cell?.textContent).join(" | "));
const teachers = () => listed().map((row) => row.split(" | ")[0]);

it("opens narrowed to the linked school and names its classes without a teacher", () => {
  hook.search = "?schoolId=s1";
  render(<SchoolClassTeachersScreen />);
  expect(teachers()).toEqual(["Cô Lan", "Thầy An"]);
  expect(screen.getByRole("alert").textContent).toContain("2 lớp của THCS A chưa có giáo viên phụ trách: 6/2, 6/10.");
});

it("lists every teacher by school and takes one off a school", async () => {
  render(<SchoolClassTeachersScreen />);
  expect(listed()).toEqual(["Cô Lan | THCS A | 7A", "Cô Lan | THCS B | 9A1, 9A2", "Thầy An | THCS A | 6A"]);

  fireEvent.click(within(screen.getAllByRole("row")[2]).getByRole("button", { name: "Thao tác khác: Cô Lan, THCS B" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Gỡ khỏi trường" }));
  expect(screen.getByText("Cô Lan sẽ không còn phụ trách lớp 9A1, 9A2 của THCS B.")).toBeInTheDocument();
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Gỡ khỏi trường" }));
  await waitFor(() => expect(hook.clear.mutateAsync).toHaveBeenCalledWith({ schoolId: "s2", teacherUserId: "u-lan" }));
});

it("opens a teacher's classes in that school", () => {
  render(<SchoolClassTeachersScreen />);
  fireEvent.click(within(screen.getAllByRole("row")[2]).getByRole("button", { name: "Sửa lớp" }));
  expect(hook.selectSchool).toHaveBeenCalledWith("s2");
  expect(screen.getByRole("dialog").textContent).toBe("u-lan@s1"); // the mock context keeps s1 selected
});

it("finds a teacher by name and narrows the list to one school", () => {
  render(<SchoolClassTeachersScreen />);
  fireEvent.change(screen.getByLabelText("Tìm giáo viên"), { target: { value: "THẦY" } });
  expect(teachers()).toEqual(["Thầy An"]);
  fireEvent.change(screen.getByLabelText("Tìm giáo viên"), { target: { value: "" } });

  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Trường" }));
  fireEvent.click(screen.getByRole("option", { name: "THCS B" }));
  expect(teachers()).toEqual(["Cô Lan"]);
});
