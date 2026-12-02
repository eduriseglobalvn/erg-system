import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import SchoolClassTeachersScreen from "@/features/lcms/school-management/screens/school-class-teachers-screen";

const hook = vi.hoisted(() => ({ clear: { isPending: false, mutateAsync: vi.fn() }, selectSchool: vi.fn() }));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({ schools: [], selectSchool: hook.selectSchool, selectedSchool: { classes: [], id: "s1" } }),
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
      assignments: [],
      candidates: [{ id: "u-lan", fullName: "Cô Lan" }, { id: "u-an", fullName: "Thầy An" }],
      teacherSchools: [
        { teacherUserId: "u-lan", schoolId: "s2", schoolName: "THCS B", classNames: ["9A1", "9A2"] },
        { teacherUserId: "u-an", schoolId: "s1", schoolName: "THCS A", classNames: ["6A"] },
        { teacherUserId: "u-lan", schoolId: "s1", schoolName: "THCS A", classNames: ["7A"] },
      ],
    } },
  }),
}));

beforeEach(() => vi.clearAllMocks());

it("lists every teacher by school and takes one off a school", async () => {
  render(<SchoolClassTeachersScreen />);
  const rows = screen.getAllByRole("row").slice(1).map((row) => [...row.querySelectorAll("td")].slice(0, 3).map((cell) => cell.textContent).join(" | "));
  expect(rows).toEqual(["Cô Lan | THCS A | 7A", "Cô Lan | THCS B | 9A1, 9A2", "Thầy An | THCS A | 6A"]);

  fireEvent.click(within(screen.getAllByRole("row")[2]).getByRole("button", { name: "Gỡ khỏi trường" }));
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
  const cells = () => screen.getAllByRole("row").slice(1).map((row) => row.querySelector("td")?.textContent);
  fireEvent.change(screen.getByLabelText("Tìm giáo viên"), { target: { value: "THẦY" } });
  expect(cells()).toEqual(["Thầy An"]);
  fireEvent.change(screen.getByLabelText("Tìm giáo viên"), { target: { value: "" } });

  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Trường" }));
  fireEvent.click(screen.getByRole("option", { name: "THCS B" }));
  expect(cells()).toEqual(["Cô Lan"]);
});
