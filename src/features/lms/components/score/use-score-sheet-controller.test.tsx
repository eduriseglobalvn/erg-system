import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, expect, test, vi } from "vitest";

import { classroomSnapshots, classroomStudents } from "@/test/fixtures/mock-classroom-data";
import { useScoreSheetController } from "./use-score-sheet-controller";

const mocks = vi.hoisted(() => ({
  loadGradebook: vi.fn(),
  notes: {} as Record<string, unknown[]>,
  subjects: [] as { id: string; name: string }[],
  upsertNote: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() } }));
vi.mock("@/platform/auth/api/auth-storage", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAuthScope: () => ({ accountId: "teacher-1", tenantId: "tenant-1" }),
}));
vi.mock("@/features/lms/api/class-subject-options", () => ({
  useClassSubjectOptions: () => ({ isLoading: false, options: mocks.subjects }),
}));
vi.mock("@/features/lms/api/lms-academic-record-api", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadGradebookWorkspace: mocks.loadGradebook,
  upsertGradebookStudentNote: mocks.upsertNote,
}));

const selectedClass = classroomSnapshots[0];
const students = classroomStudents.filter((item) => item.classId === selectedClass.id).slice(0, 2);
const student = students[0];

function renderController() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useScoreSheetController(students, selectedClass), { wrapper }).result;
}

/** Opens the dialog once the saved notes are loaded. */
async function openClassificationDialog(controller: ReturnType<typeof renderController>) {
  await waitFor(() => {
    act(() => controller.current.requestClassificationChange(student, "E"));
    expect(controller.current.pendingClassification).not.toBeNull();
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.notes = {};
  mocks.loadGradebook.mockImplementation(async ({ subjectId }) => ({ columns: [], notes: mocks.notes[subjectId] ?? [], scores: [] }));
  mocks.upsertNote.mockImplementation(async (input) => {
    const note = { ...input, updatedAt: "2026-12-30T00:00:00Z", version: 1 };
    mocks.notes[input.subjectId] = [note];
    return note;
  });
});

test("a class with one subject saves the classification and comment without picking the subject", async () => {
  mocks.subjects = [{ id: "tin", name: "Tin học" }];
  const controller = renderController();
  await openClassificationDialog(controller);
  act(() => controller.current.setClassificationComment(" Nói chuyện nhiều "));
  act(() => controller.current.saveClassificationChange());

  await waitFor(() => expect(toast.success).toHaveBeenCalled());
  expect(mocks.upsertNote).toHaveBeenCalledWith(expect.objectContaining({
    classification: "E", classificationComment: "Nói chuyện nhiều", studentId: student.id, subjectId: "tin",
  }));
  await waitFor(() => expect(controller.current.getClassification(student)).toBe("E"));
  expect(controller.current.pendingClassification).toBeNull();
});

test("with several subjects the teacher is asked to pick one before writing the comment", () => {
  mocks.subjects = [{ id: "tin", name: "Tin học" }, { id: "anh", name: "Tiếng Anh" }];
  const controller = renderController();
  act(() => controller.current.requestClassificationChange(student, "E"));
  expect(controller.current.pendingClassification).toBeNull();
  expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining("Chọn môn học"));

  act(() => controller.current.updateBonusScore(student.id, "1"));
  act(() => controller.current.saveBonusScore(student.id));
  expect(controller.current.bonusScores[student.id]).toBeUndefined();
  expect(toast.error).not.toHaveBeenCalled();
  expect(mocks.upsertNote).not.toHaveBeenCalled();
});

test("a classification saved in one subject does not show in another", async () => {
  mocks.subjects = [{ id: "tin", name: "Tin học" }, { id: "anh", name: "Tiếng Anh" }];
  const controller = renderController();
  const original = controller.current.getClassification(student);
  act(() => controller.current.setSelectedSubject("tin"));
  await openClassificationDialog(controller);
  act(() => controller.current.setClassificationComment("Quậy"));
  act(() => controller.current.saveClassificationChange());
  await waitFor(() => expect(controller.current.getClassification(student)).toBe("E"));

  act(() => controller.current.setSelectedSubject("anh"));
  expect(controller.current.getClassification(student)).toBe(original);
});

test("nothing is saved while the saved notes are not loaded, so the old bonus and classification are not wiped", async () => {
  mocks.subjects = [{ id: "tin", name: "Tin học" }];
  mocks.loadGradebook.mockRejectedValue(new Error("offline"));
  const controller = renderController();
  await waitFor(() => expect(mocks.loadGradebook).toHaveBeenCalled());

  act(() => controller.current.requestClassificationChange(student, "E"));
  expect(controller.current.pendingClassification).toBeNull();
  act(() => controller.current.updateBonusScore(student.id, "1"));
  act(() => controller.current.saveBonusScore(student.id));
  expect(controller.current.bonusScores[student.id]).toBeUndefined();
  expect(toast.warning).toHaveBeenCalledTimes(2);
  expect(mocks.upsertNote).not.toHaveBeenCalled();
});

test("changing the classification sends the saved bonus back", async () => {
  mocks.subjects = [{ id: "tin", name: "Tin học" }];
  mocks.notes = { tin: [{ bonusScore: 2, classification: null, classificationComment: null, studentId: student.id, updatedAt: "2026-12-29T00:00:00Z", version: 1 }] };
  const controller = renderController();
  await openClassificationDialog(controller);
  act(() => controller.current.setClassificationComment("Quậy"));
  act(() => controller.current.saveClassificationChange());
  await waitFor(() => expect(mocks.upsertNote).toHaveBeenCalledWith(expect.objectContaining({ bonusScore: 2, classification: "E" })));
});
