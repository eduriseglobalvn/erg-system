import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { SchoolClassTeachersDialog } from "@/features/lcms/school-management/components/setup/school-class-teachers-dialog";
import type { SchoolClass } from "@/features/lcms/school-management/types/school-management-types";

const api = vi.hoisted(() => ({
  getSchoolClassTeachers: vi.fn(),
  setSchoolTeacherClasses: vi.fn(),
}));
vi.mock("@/features/lcms/school-management/api/school-management-api", () => ({
  ...api,
  schoolManagementQueryKeys: { classTeachers: (...parts: string[]) => ["class-teachers", ...parts] },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

const classes = [
  { id: "c6a", name: "6A", grade: "6" },
  { id: "c6b", name: "6B", grade: "6" },
  { id: "c7a", name: "7A", grade: "7" },
] as SchoolClass[];
const onClose = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  api.getSchoolClassTeachers.mockResolvedValue({
    assignments: [
      { classId: "c6a", teacherUserId: "u-lan", teacherName: "Cô Lan" },
      { classId: "c7a", teacherUserId: "u-minh", teacherName: "Thầy Minh" },
    ],
    candidates: [
      { id: "u-lan", fullName: "Cô Lan", email: "lan@erg.test" },
      { id: "u-minh", fullName: "Thầy Minh", email: null },
    ],
    teacherSchools: [
      { teacherUserId: "u-lan", schoolId: "s1", schoolName: "THCS A", classNames: ["6A"] },
      { teacherUserId: "u-lan", schoolId: "s2", schoolName: "THCS B", classNames: ["9A1", "9A2"] },
    ],
  });
  api.setSchoolTeacherClasses.mockResolvedValue(undefined);
});

async function openAndPick(name: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SchoolClassTeachersDialog classes={classes} onClose={onClose} schoolId="s1" />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(api.getSchoolClassTeachers).toHaveBeenCalled());
  fireEvent.mouseDown(screen.getByLabelText("Giáo viên"));
  fireEvent.click(await screen.findByRole("option", { name: new RegExp(name) }));
}

const ticked = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).checked;

it("pre-ticks the classes the picked teacher already has, grouped by grade", async () => {
  await openAndPick("Cô Lan");
  expect(screen.getByText("Khối 6")).toBeTruthy();
  expect(screen.getByText("Khối 7")).toBeTruthy();
  expect([ticked("6A"), ticked("6B"), ticked("7A")]).toEqual([true, false, false]);
});

it("opened inside a school, lists only that school's teachers and their classes there", async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SchoolClassTeachersDialog classes={classes} onClose={onClose} schoolId="s1" />
    </QueryClientProvider>,
  );
  const list = await screen.findByRole("list", { name: "Giáo viên phụ trách của trường" });
  expect(list.textContent).toBe("Cô Lan: 6AThầy Minh: 7A");
});

it("lists the schools each teacher is in charge of, before and after picking one", async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SchoolClassTeachersDialog classes={classes} onClose={onClose} schoolId="s1" schoolPicker={<span />} />
    </QueryClientProvider>,
  );
  const list = await screen.findByRole("list", { name: "Trường mỗi giáo viên phụ trách" });
  expect(list.textContent).toBe("Cô Lan: THCS A (6A) · THCS B (9A1, 9A2)");
  fireEvent.mouseDown(screen.getByLabelText("Giáo viên"));
  fireEvent.click(await screen.findByRole("option", { name: /Thầy Minh/ }));
  expect(screen.getByText("Chưa phụ trách trường nào.")).toBeTruthy();
});

it("saves the ticked class ids for that teacher and closes", async () => {
  await openAndPick("Cô Lan");
  fireEvent.click(screen.getByLabelText("6A"));
  fireEvent.click(screen.getByLabelText("7A"));
  fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(api.setSchoolTeacherClasses).toHaveBeenCalledWith("s1", "u-lan", ["c7a"]);
});
