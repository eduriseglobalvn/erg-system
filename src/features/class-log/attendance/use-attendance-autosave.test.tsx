import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";

import { readDraft, writeDraft } from "./attendance-draft";
import { periodKey, toApiStatus, type AttendanceMark, type LessonLogPeriod, type SaveAttendanceAndLogInput } from "./attendance-model";
import { usePeriodAttendance } from "./use-period-attendance";

const api = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn() }));
vi.mock("./attendance-api", () => ({ loadLessonCurriculum: vi.fn(), loadTeacherDayPeriods: api.load, saveAttendanceAndLog: api.save }));
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ searchStr: "?date=2026-12-11" }) }));
vi.mock("@/features/lms/api/lms-academic-record-query", () => ({ resolveAcademicRecordIdentity: () => ({ accountId: "anonymous", tenantId: "t" }) }));
vi.mock("@/features/lms/api/lms-class-rosters-api", () => ({
  loadLmsClassRosters: async () => [{ students: { items: [{ fullName: "Lê An", id: "an" }, { fullName: "Lê Bình", id: "binh" }] } }],
}));

const period = (periodNo: number, more: Partial<LessonLogPeriod> = {}): LessonLogPeriod => ({
  absentees: [], actualPeriod: periodNo, classId: "c", className: "9A5", comment: `sổ tiết ${periodNo}`, date: "2026-12-11", eventId: "e", extraPeriods: [], happened: true, late: false,
  lateStudents: [], lessonTitle: null, locked: false, periodNo, ppctPeriod: periodNo, started: true, status: "PENDING", subjectId: "tin", subjectName: "IC3", version: 3, ...more,
});

/** The rules of the real server that matter here: the first save of a double lesson is copied to later periods without attendance. */
let day: LessonLogPeriod[];
let taken: Set<number>;
const write = (periodNo: number, records: SaveAttendanceAndLogInput["records"], copy = false) => {
  const pick = (status: AttendanceMark) => records.filter((record) => record.status === toApiStatus(status)).map(({ studentId }) => ({ shortName: studentId, studentId }));
  taken.add(periodNo);
  day = day.map((item) => (item.periodNo !== periodNo ? item : {
    ...item,
    absentees: [...pick("absentExcused").map((a) => ({ ...a, excused: true })), ...pick("absentUnexcused").map((a) => ({ ...a, excused: false }))],
    lateStudents: copy ? [] : pick("late"),
  }));
};
const absent = (periodNo: number) => day.find((item) => item.periodNo === periodNo)!.absentees.map((item) => item.studentId);
const refuse = (code: string) => new ApiClientError("x", "GRAPHQL_ERROR", 200, [{ extensions: { code } }]);

beforeEach(() => {
  localStorage.clear();
  day = [period(1), period(2)];
  taken = new Set();
  api.load.mockReset().mockImplementation(async () => day);
  api.save.mockReset().mockImplementation(async (input: SaveAttendanceAndLogInput) => {
    const later = day.filter((item) => item.periodNo > input.periodNo && !taken.has(item.periodNo)).map((item) => item.periodNo);
    write(input.periodNo, input.records);
    later.forEach((no) => write(no, input.records, true));
    return { ...day.find((item) => item.periodNo === input.periodNo)!, attendancePeriods: [input.periodNo, ...later] };
  });
});

async function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const view = renderHook(() => usePeriodAttendance(), { wrapper });
  await waitFor(() => expect(view.result.current.editable).toBe(true));
  return view;
}
const settled = { timeout: 3000 };

it("saves a click by itself, with the log as it was, and once for quick clicks", async () => {
  day = [period(1)];
  const { result } = await open();
  expect(result.current.saveState).toBe("idle");
  act(() => result.current.setMark("an", "absentUnexcused"));
  act(() => result.current.setMark("an", "absentExcused"));
  expect(result.current.saveState).toBe("saving");
  await waitFor(() => expect(result.current.saveState).toBe("saved"), settled);
  expect(api.save).toHaveBeenCalledTimes(1);
  expect(api.save.mock.calls[0][0]).toMatchObject({ actualPeriod: 1, comment: "sổ tiết 1", expectedVersion: 3, periodNo: 1 });
  expect(result.current.marks.an).toBe("absentExcused");
  expect(readDraft("anonymous", periodKey(day[0]))).toBeNull();
});

it("keeps the later period of a double lesson in step, also when a click is taken back", async () => {
  const { result } = await open();
  act(() => result.current.setMark("an", "absentExcused"));
  await waitFor(() => expect(result.current.saveState).toBe("saved"), settled);
  expect([absent(1), absent(2)]).toEqual([["an"], ["an"]]);
  expect(result.current.savedPeriods).toEqual([1, 2]);

  act(() => result.current.setMark("an", "present"));
  act(() => result.current.setMark("binh", "absentExcused"));
  await waitFor(() => expect([absent(1), absent(2)]).toEqual([["binh"], ["binh"]]), settled);
  await waitFor(() => expect(result.current.saveState).toBe("saved"), settled);
});

it("leaves a later period alone where the teacher marked it differently", async () => {
  const { result } = await open();
  act(() => result.current.selectPeriod(2));
  act(() => result.current.setMark("an", "absentUnexcused"));
  await waitFor(() => expect(result.current.saveState).toBe("saved"), settled);
  act(() => result.current.selectPeriod(1));
  act(() => result.current.setMark("an", "absentExcused"));
  await waitFor(() => expect(absent(1)).toEqual(["an"]), settled);
  await waitFor(() => expect(result.current.saveState).toBe("saved"), settled);
  expect(day[1].absentees).toEqual([{ excused: false, shortName: "an", studentId: "an" }]);
});

it("sends the click still waiting when the teacher leaves the page", async () => {
  const { result, unmount } = await open();
  act(() => result.current.setMark("an", "absentExcused"));
  expect(api.save).not.toHaveBeenCalled();
  unmount();
  await waitFor(() => expect(absent(1)).toEqual(["an"]));
});

it("takes a newer log by itself, but asks when the attendance itself changed elsewhere", async () => {
  day = [period(1)];
  const { result } = await open();
  api.save.mockRejectedValueOnce(refuse("STALE_VERSION"));
  day = [period(1, { comment: "sửa ở nơi khác", version: 4 })];
  act(() => result.current.setMark("an", "absentExcused"));
  await waitFor(() => expect(absent(1)).toEqual(["an"]), settled);
  expect(api.save.mock.calls[1][0]).toMatchObject({ comment: "sửa ở nơi khác", expectedVersion: 4 });
  await waitFor(() => expect(result.current.saveState).toBe("saved"), settled);

  api.save.mockRejectedValueOnce(refuse("STALE_ATTENDANCE"));
  act(() => result.current.setMark("binh", "absentExcused"));
  await waitFor(() => expect(result.current.clash?.periodNo).toBe(1), settled);
  expect(result.current.saveState).toBe("held");
  await act(() => result.current.resolveClash(true));
  await waitFor(() => expect(absent(1)).toEqual(["an", "binh"]), settled);
});

it("does not send what an earlier visit left until the teacher says so", async () => {
  writeDraft("anonymous", periodKey(day[0]), { at: 1, marks: { an: "absentExcused" } });
  const { result } = await open();
  expect(result.current.saveState).toBe("held");
  act(() => result.current.setMark("binh", "absentExcused"));
  await new Promise((done) => setTimeout(done, 1000));
  expect(absent(1)).toEqual([]);
  act(() => result.current.retry());
  await waitFor(() => expect(absent(1)).toEqual(["an", "binh"]), settled);
});

it("does not mark a lesson that has not begun or is locked", async () => {
  day = [period(1, { started: false }), period(4, { eventId: "e4", locked: true })];
  const client = new QueryClient();
  const { result } = renderHook(() => usePeriodAttendance(), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await waitFor(() => expect(result.current.students).toHaveLength(2));
  expect(result.current).toMatchObject({ editable: false, started: false });
  act(() => result.current.setMark("an", "late"));
  act(() => result.current.selectGroup(result.current.groups[1].key));
  expect(result.current).toMatchObject({ editable: false, locked: true });
  act(() => result.current.setMark("an", "late"));
  expect(result.current.saveState).toBe("idle");
});
