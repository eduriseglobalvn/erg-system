import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import type { ClassroomSnapshot } from "@/domain/school/classroom-types";

vi.mock("@/lib/api-client", async (importOriginal) => ({ ...(await importOriginal<object>()), hasApiBase: () => true }));
vi.mock("@/features/lms/api/lms-classroom-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/lms/api/lms-classroom-api")>();
  return {
    ...actual,
    loadLmsClassWorkspace: vi.fn(async ({ classId }: { classId: string }) => ({
      assignments: { items: [], totalElements: 0 },
      classInfo: { grade: 9, id: classId, name: classId.toUpperCase(), schoolId: "school-1" },
      students: { items: [{ academicClassId: classId, fullName: `Học sinh ${classId}`, id: `s-${classId}`, status: classId === "8a1" ? "PENDING_APPROVAL" : "ACTIVE" }], totalElements: 1 },
    })),
  };
});

const { ClassManagementPage } = await import("./class-management-page");

const classes = ["9a1", "9a5", "8a1"].map((id) => ({
  className: id.toUpperCase(),
  gradeLabel: id.startsWith("9") ? "Khối 9" : "Khối 8",
  id,
  schoolId: "school-1",
  schoolName: "THCS",
})) as ClassroomSnapshot[];

async function pick(label: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  fireEvent.click(within(await screen.findByRole("listbox")).getByRole("option", { name: option }));
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
}

test("switching to Theo nhóm and back keeps the class filter usable and returns to the selected class", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ClassManagementPage classes={classes} selectedClass={classes[1]} selectedSchoolName="THCS" students={[]} />
    </QueryClientProvider>,
  );
  expect(await screen.findByRole("heading", { name: "Theo dõi học sinh · 9A5" })).toBeTruthy();

  await pick("Kiểu xem", "Theo nhóm");
  await pick("Kiểu xem", "Theo lớp");
  // Back on the class the header picked, not the first class of the school.
  expect(await screen.findByRole("heading", { name: "Theo dõi học sinh · 9A5" })).toBeTruthy();

  await pick("Phạm vi", "9A1");
  expect(await screen.findByRole("heading", { name: "Theo dõi học sinh · 9A1" })).toBeTruthy();

  await pick("Kiểu xem", "Theo nhóm");
  await pick("Kiểu xem", "Theo khối");
  await pick("Phạm vi", "Khối 8");
  expect(await screen.findByRole("heading", { name: "Theo dõi học sinh · Khối 8" })).toBeTruthy();
  expect(await screen.findAllByText("Học sinh 8a1")).not.toHaveLength(0);
});

test("a student the teacher added shows as waiting for PĐT approval", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ClassManagementPage classes={classes} selectedClass={classes[2]} selectedSchoolName="THCS" students={[]} />
    </QueryClientProvider>,
  );
  expect(await screen.findAllByText("Chờ PĐT duyệt")).not.toHaveLength(0);
});
