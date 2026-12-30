import { describe, expect, it, vi } from "vitest";

import { createOfflineTeachingCommandAdapter } from "@/features/lms/offline-teaching";
import { MemoryOfflineOutboxStore } from "@/platform/offline";

import { attendanceRows } from "./attendance-export";
import { attendanceCommand, attendanceOfflinePolicy, classifyReplayError } from "./attendance-offline";
import {
  buildSaveInput,
  carriedMarks,
  countMarks,
  followMark,
  groupPeriods,
  initialMarks,
  lessonRun,
  markFromKey,
  periodRangeLabel,
  ppctLag,
  shortDateLabel,
  saveIdempotencyKey,
  searchStudents,
  type LessonLogPeriod,
} from "./attendance-model";

const period = (periodNo: number, over: Partial<LessonLogPeriod> = {}): LessonLogPeriod => ({
  absentees: [],
  actualPeriod: 10 + periodNo,
  classId: "c1",
  className: "6A4",
  comment: null,
  date: "2026-11-12",
  eventId: "e1",
  happened: true,
  late: false,
  lessonTitle: null,
  periodNo,
  ppctPeriod: 10 + periodNo,
  status: "PENDING",
  subjectName: "Tin học",
  version: 0,
  ...over,
});

const students = [{ id: "s1", name: "An" }, { id: "s2", name: "Bình" }, { id: "s3", name: "Chi" }];

describe("attendance model", () => {
  it("maps keys 1-4 to the four marks and ignores the rest", () => {
    expect(["1", "2", "3", "4"].map(markFromKey)).toEqual(["present", "late", "absentUnexcused", "absentExcused"]);
    expect(markFromKey("5")).toBeNull();
    expect(markFromKey("a")).toBeNull();
  });

  it("defaults to present and reads absences and late marks back from the log", () => {
    const marks = initialMarks(students, { absentees: [{ excused: true, shortName: "An", studentId: "s1" }, { excused: false, shortName: "Chi", studentId: "s3" }], lateStudents: [{ shortName: "Bình", studentId: "s2" }] });
    expect(marks).toEqual({ s1: "absentExcused", s2: "late", s3: "absentUnexcused" });
    expect(countMarks(students, marks)).toEqual({ absentExcused: 1, absentUnexcused: 1, late: 1, present: 0 });
  });

  it("merges consecutive periods of one event into a rail card", () => {
    const groups = groupPeriods([period(2), period(1), period(5, { eventId: "e2" }), period(4, { eventId: "e1" })]);
    expect(groups.map((group) => group.periods.map((item) => item.periodNo))).toEqual([[1, 2], [4], [5]]);
    expect(periodRangeLabel(groups[0].periods)).toBe("Tiết 1–2");
    expect(periodRangeLabel(groups[1].periods)).toBe("Tiết 4");
  });

  it("builds the save input with API statuses, trimmed comment and the loaded version", () => {
    const input = buildSaveInput(period(1, { version: 3 }), students, { s1: "late", s2: "absentExcused" }, { actualPeriod: 8, comment: "  ok  " });
    expect(input).toMatchObject({ actualPeriod: 8, comment: "ok", expectedVersion: 3, periodNo: 1 });
    expect(input.records).toEqual([
      { status: "LATE", studentId: "s1" },
      { status: "EXCUSED", studentId: "s2" },
      { status: "PRESENT", studentId: "s3" },
    ]);
    expect(buildSaveInput(period(1), students, {}, { actualPeriod: 1, comment: " " })).not.toHaveProperty("comment");
  });

  it("reports PPCT lag as positive when teaching behind", () => {
    expect(ppctLag({ actualPeriod: 8, ppctPeriod: 10 })).toBe(2);
    expect(ppctLag({ actualPeriod: 10, ppctPeriod: 10 })).toBe(0);
  });

  it("sends the further lessons of a period, counts the lag from the furthest one and keys the outbox on them", () => {
    const one = buildSaveInput(period(1), students, {}, { actualPeriod: 8, comment: "" });
    const many = buildSaveInput(period(1), students, {}, { actualPeriod: 8, comment: "", extraPeriods: [9, 10] });
    // a save queued before several lessons per period has no extraPeriods: the server keeps what it has
    expect(one).not.toHaveProperty("extraPeriods");
    expect(many.extraPeriods).toEqual([9, 10]);
    expect(saveIdempotencyKey(many)).not.toBe(saveIdempotencyKey(one));
    expect(ppctLag({ actualPeriod: 8, extraPeriods: [9, 10], ppctPeriod: 10 })).toBe(0);
  });

  it("keys the outbox by event+date+period and changes only when the content does", () => {
    const base = buildSaveInput(period(1), students, {}, { actualPeriod: 1, comment: "" });
    const same = saveIdempotencyKey(base);
    expect(same.startsWith("attendance-log:e1:2026-11-12:1:")).toBe(true);
    expect(saveIdempotencyKey({ ...base })).toBe(same);
    expect(saveIdempotencyKey({ ...base, actualPeriod: 2 })).not.toBe(same);
  });
});

describe("attendance labels and export", () => {
  it("labels the weekday without shifting the day", () => {
    expect(shortDateLabel("2026-11-12")).toBe("Thứ 5 12/11");
    expect(shortDateLabel("2026-11-15")).toBe("Chủ nhật 15/11");
    expect(shortDateLabel("bad")).toBe("");
  });

  it("exports one row per student with the board labels and neutralises formulas", () => {
    const rows = attendanceRows([{ id: "a", name: "=cmd" }, { id: "b", name: "Bùi Xuân Anh" }], { a: "absentUnexcused" });
    expect(rows[0]).toEqual(["STT", "Họ và tên đệm", "Tên", "Trạng thái"]);
    expect(rows[1]).toEqual([1, "", "'=cmd", "Vắng K"]);
    expect(rows[2]).toEqual([2, "Bùi Xuân", "Anh", "Có mặt"]);
  });

});

describe("attendance offline outbox", () => {
  const scope = { accountId: "teacher-a", tenantId: "tenant-a" };
  const input = buildSaveInput(period(1), students, { s2: "absentUnexcused" }, { actualPeriod: 11, comment: "" });
  const make = (online: boolean) => createOfflineTeachingCommandAdapter({
    capability: attendanceOfflinePolicy(scope),
    isOnline: () => online,
    scope: { ...scope, workspace: "TEACHER" },
    store: new MemoryOfflineOutboxStore(),
  });

  it("queues the save when offline and does not call the server", async () => {
    const adapter = make(false);
    const send = vi.fn();
    const result = await adapter.execute({ ...attendanceCommand(input), send });
    expect(result.status).toBe("pending");
    expect(send).not.toHaveBeenCalled();
    expect(await adapter.list()).toHaveLength(1);
  });

  it("sends once online and replays a queued save exactly once", async () => {
    const adapter = make(false);
    await adapter.execute({ ...attendanceCommand(input), send: vi.fn() });
    const send = vi.fn().mockResolvedValue({ kind: "succeeded" });
    await adapter.replay(send, { isOnline: () => true });
    await adapter.replay(send, { isOnline: () => true });
    expect(send).toHaveBeenCalledTimes(1);

    const online = make(true);
    const direct = vi.fn().mockResolvedValue({ version: 1 });
    expect(await online.execute({ ...attendanceCommand(input), send: direct })).toMatchObject({ status: "confirmed" });
    expect(direct).toHaveBeenCalledTimes(1);
    expect(await online.list()).toHaveLength(0);
  });

  it("stops queued saves that the server will never accept", () => {
    const mutation = { entityId: "e", entityType: "t", idempotencyKey: "k", operationId: "o" };
    expect(classifyReplayError(new Error("net"), mutation).kind).toBe("retry");
  });
});

describe("searchStudents", () => {
  it("finds by name or by the exact class number", () => {
    const roster = Array.from({ length: 12 }, (_, i) => ({ id: `s${i + 1}`, name: `Lê ${i === 4 ? "Ngân" : "An"}` }));
    const found = (search: string) => searchStudents(roster, search).map((student) => student.id);
    expect(found("1")).toEqual(["s1"]);
    expect(found(" 012 ")).toEqual(["s12"]);
    expect(found("99")).toEqual([]);
    expect(found("NGÂN")).toEqual(["s5"]);
    expect(found("ngan")).toEqual(["s5"]);
    expect(found(" ")).toHaveLength(12);
  });
});

describe("a double lesson", () => {
  it("takes the back-to-back periods of the same class and subject, as one event or several", () => {
    const day = [period(1), period(2, { eventId: "e2" }), period(3, { classId: "c2" }), period(4), period(5, { subjectId: "van" })];
    expect(lessonRun(day, day[1]).map((item) => item.periodNo)).toEqual([1, 2]);
    expect(lessonRun(day, day[3]).map((item) => item.periodNo)).toEqual([4]);
  });

  it("carries a change to a later period only while that period still agrees", () => {
    expect(followMark({}, "s1", "present", "absentExcused")).toEqual({ s1: "absentExcused" });
    expect(followMark({ s1: "absentExcused" }, "s1", "absentExcused", "late")).toEqual({ s1: "present" });
    expect(followMark({ s1: "absentUnexcused" }, "s1", "present", "absentExcused")).toBeNull();
    expect(followMark({}, "s1", "present", "late")).toBeNull();
  });
});

describe("carriedMarks", () => {
  it("counts a latecomer as present in the next period and keeps the absentees", () => {
    expect(carriedMarks({ s1: "late", s2: "absentExcused", s3: "absentUnexcused", s4: "present" }))
      .toEqual({ s1: "present", s2: "absentExcused", s3: "absentUnexcused", s4: "present" });
  });
});
