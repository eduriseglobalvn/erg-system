import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { classroomSnapshots, classroomStudents } from "@/test/fixtures/mock-classroom-data";

const backend = vi.hoisted(() => ({
  notes: [] as Record<string, unknown>[],
  lessons: [] as Record<string, unknown>[],
  subjects: [] as { id: string; name: string }[],
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
  upsert: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: backend.toast }));
vi.mock("@/platform/auth/api/auth-storage", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAuthScope: () => ({ accountId: "teacher-1", tenantId: "erg" }),
}));
vi.mock("@/features/lms/api/class-subject-options", () => ({ useClassSubjectOptions: () => ({ isLoading: false, options: backend.subjects }) }));
vi.mock("@/features/teaching-calendar/api/teaching-calendar-api", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadLmsMyTeachingCalendar: async () => ({ events: backend.lessons }),
}));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/hooks/use-virtual-list", () => ({
  useVirtualList: ({ count }: { count: number }) => ({ getVirtualItems: () => Array.from({ length: count }, (_, index) => ({ end: 40, index, start: 0 })) }),
}));
vi.mock("@/features/lms/api/lms-academic-record-api", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadGradebookWorkspace: async ({ subjectId }: { subjectId: string }) => ({
    classId: "c", columns: [], notes: backend.notes.filter((note) => note.subjectId === subjectId), scores: [], subjectId, tenantId: "erg",
  }),
  upsertGradebookStudentNote: backend.upsert,
}));

const { lmsAcademicRecordQueryKeys } = await import("@/features/lms/api/lms-academic-record-query");
const { ScoreSheetPanel } = await import("@/features/lms/components/score-sheet-panel");

const selectedClass = classroomSnapshots[0];
const student = classroomStudents.filter((item) => item.classId === selectedClass.id)[0];

const sheet = (client: QueryClient) => (
  <QueryClientProvider client={client}>
    <ScoreSheetPanel selectedClass={selectedClass} selectedSchoolName="THCS" students={[student]} />
  </QueryClientProvider>
);

// Same freshness as the app, so a cached copy counts as fresh unless the query says otherwise.
const open = (client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } })) => render(sheet(client));

const band = () => screen.getByRole("combobox", { name: `Xếp loại ${student.name}` });

async function pick(name: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name }));
  fireEvent.click(within(await screen.findByRole("listbox")).getByRole("option", { name: option }));
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
}

async function classify(to: string, comment: string) {
  await pick(`Xếp loại ${student.name}`, to);
  fireEvent.change(await screen.findByLabelText(/Nhận xét \(bắt buộc\)/), { target: { value: comment } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
  backend.lessons = [];
  backend.notes = [];
  backend.subjects = [{ id: "tin", name: "Tin học" }];
  backend.upsert.mockImplementation(async (input: Record<string, unknown>) => {
    const note = { ...input, updatedAt: "2026-12-30T00:00:00Z", version: 1 };
    backend.notes = [...backend.notes.filter((item) => item.studentId !== input.studentId || item.subjectId !== input.subjectId), note];
    return note;
  });
});

test("a class with one subject saves the classification and its comment without picking the subject, and shows them after a reload", async () => {
  const view = open();
  expect(await screen.findByText("Môn Tin học")).toBeTruthy();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await classify("E", "Cần cố gắng");
  await waitFor(() => expect(backend.toast.success).toHaveBeenCalled());
  expect(backend.upsert).toHaveBeenCalledWith(expect.objectContaining({ classification: "E", classificationComment: "Cần cố gắng", subjectId: "tin" }));

  view.unmount();
  open();
  await waitFor(() => expect(band()).toHaveTextContent("E"));
  fireEvent.click(await screen.findByRole("button", { name: `Sửa nhận xét xếp loại của ${student.name}` }));
  expect(await screen.findByLabelText(/Nhận xét \(bắt buộc\)/)).toHaveValue("Cần cố gắng");
});

test("with several subjects and no lessons of the teacher it asks for one before the comment is typed, then remembers it", async () => {
  backend.subjects = [{ id: "tin", name: "Tin học" }, { id: "ic3", name: "IC3" }];
  const view = open();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await pick(`Xếp loại ${student.name}`, "E");
  expect(backend.toast.warning).toHaveBeenCalledWith(expect.stringContaining("Chọn môn học"));
  expect(screen.queryByLabelText(/Nhận xét/)).toBeNull();

  await pick("Chọn môn học", "IC3");
  await new Promise((resolve) => setTimeout(resolve, 0));
  await classify("E", "Yếu phần Excel");
  await waitFor(() => expect(backend.toast.success).toHaveBeenCalled());

  view.unmount();
  open();
  await waitFor(() => expect(screen.getByRole("combobox", { name: "Chọn môn học" })).toHaveTextContent("IC3"));
  await waitFor(() => expect(band()).toHaveTextContent("E"));
});

test("a class with two subjects opens on the one this teacher has in the timetable, with nothing to choose", async () => {
  backend.subjects = [{ id: "tin", name: "Tin học" }, { id: "ic3", name: "IC3" }];
  backend.lessons = [{ classId: selectedClass.id, startAt: "2026-12-28T07:30:00+07:00", subjectId: "ic3", subjectName: "IC3" }];
  open();
  expect(await screen.findByText("Môn IC3")).toBeTruthy();
  expect(screen.queryByRole("combobox", { name: "Chọn môn học" })).toBeNull();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await classify("E", "Yếu phần Excel");
  await waitFor(() => expect(backend.upsert).toHaveBeenCalledWith(expect.objectContaining({ subjectId: "ic3" })));
});

test("an old copy of the sheet from the disk cache is replaced by what the server has", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
  client.setQueryData(
    lmsAcademicRecordQueryKeys.gradebook({ accountId: "teacher-1", classId: selectedClass.id, schoolId: selectedClass.schoolId, subjectId: "tin", tenantId: "erg" }),
    { classId: selectedClass.id, columns: [], notes: [], scores: [], subjectId: "tin", tenantId: "erg" },
  );
  backend.notes = [{ bonusScore: null, classification: "E", classificationComment: "Cần cố gắng", studentId: student.id, subjectId: "tin", version: 1 }];
  // On a reload the subject list arrives after the sheet is on screen.
  const subjects = backend.subjects;
  backend.subjects = [];
  const view = open(client);
  backend.subjects = subjects;
  view.rerender(sheet(client));
  expect(await screen.findByRole("button", { name: `Sửa nhận xét xếp loại của ${student.name}` })).toBeTruthy();
  expect(band()).toHaveTextContent("E");
});

test("a refused save keeps the dialog and the typed comment", async () => {
  backend.upsert.mockRejectedValue(new Error("offline"));
  open();
  expect(await screen.findByText("Môn Tin học")).toBeTruthy();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await classify("E", "Cần cố gắng");
  await waitFor(() => expect(backend.toast.error).toHaveBeenCalled());
  expect(screen.getByLabelText(/Nhận xét \(bắt buộc\)/)).toHaveValue("Cần cố gắng");
});
