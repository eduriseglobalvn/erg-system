import { expect, it } from "vitest";

import { filterInboxEntries, mergeInboxEntries, threadTitle } from "./student-inbox-entries";

it.each([["male", "Thầy An"], ["FEMALE", "Cô An"], [null, "Thầy/Cô An"], ["other", "Thầy/Cô An"]])("calls a teacher of gender %s \"%s\"", (teacherGender, name) => {
  const thread = { questionIndex: 2, status: "ANSWERED", teacherGender, teacherName: "An" } as Parameters<typeof threadTitle>[0];
  expect(threadTitle(thread)).toBe(`${name} đã trả lời câu 2`);
});

it("pins what must be seen first and names automated notices by what they are about", () => {
  type Notes = Parameters<typeof mergeInboxEntries>[1];
  const note = (id: string, createdAt: string, extra: object) => ({ id, title: id, bodyPreview: "", createdAt, eventType: "X", unread: true, priorityLevel: "INFO", requireReadAck: false, ackedAt: null, ...extra });
  const notes = [
    note("new-homework", "2026-12-24T10:00:00Z", { eventType: "ASSIGNMENT_CREATED" }),
    note("urgent", "2026-12-20T10:00:00Z", { priorityLevel: "URGENT" }),
    note("important-read", "2026-12-23T10:00:00Z", { priorityLevel: "IMPORTANT", unread: false }),
    note("to-confirm", "2026-12-21T10:00:00Z", { requireReadAck: true, unread: false }),
    note("reminder", "2026-12-22T10:00:00Z", { eventType: "POLICY_REMINDER", type: "company" }),
    note("result", "2026-12-19T10:00:00Z", { eventType: "ATTEMPT_SUBMITTED", unread: false }),
  ] as unknown as Notes;
  const threads = [{ id: "t1", questionIndex: 1, status: "ANSWERED", teacherName: "An", unread: true, lastMessageAt: "2026-12-18T10:00:00Z" }] as unknown as Parameters<typeof mergeInboxEntries>[0];
  const entries = mergeInboxEntries(threads, notes, new Set());

  expect(entries.map((entry) => entry.key)).toEqual(["note:to-confirm", "note:urgent", "thread:t1", "note:new-homework", "note:important-read", "note:reminder", "note:result"]);
  expect(entries.filter((entry) => entry.pinned).map((entry) => entry.flag?.label)).toEqual(["Cần xác nhận", "Khẩn", "Thầy cô trả lời"]);
  // read and nothing to confirm: keeps its label, leaves the top
  expect(entries[4]).toMatchObject({ pinned: false, flag: { label: "Quan trọng" } });
  expect(entries.slice(3).map((entry) => entry.kind)).toEqual(["HOMEWORK", "SYSTEM", "REMINDER", "RESULT"]);
  expect(filterInboxEntries(entries, "UNREAD").map((entry) => entry.key)).toEqual(["note:to-confirm", "note:urgent", "thread:t1", "note:new-homework", "note:reminder"]);
  // opened in this session: the thread drops out of the pinned group at once
  expect(mergeInboxEntries(threads, [] as unknown as Notes, new Set(["t1"]))[0]).toMatchObject({ pinned: false, flag: null });
});
