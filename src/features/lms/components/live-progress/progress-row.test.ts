import { describe, expect, it } from "vitest";

import { byAttention, fastAnswerNote, integrityNote, matchesFilter, type StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";

const row = (name: string, status: StudentProgressRow["status"], presence?: StudentProgressRow["presence"]) => ({ name, status, presence });

describe("anti-cheat note", () => {
  it("names only the non-zero counters, in a fixed order", () => {
    expect(integrityNote({ uniformClickCount: 1, pasteBlockedCount: 2, fastAnswerCount: 0, unknown: 9 })).toBe("dán bị chặn 2 · click đều bất thường 1");
    expect(integrityNote({ focusLostCount: 0 })).toBe("");
    expect(integrityNote({ otherDeviceCount: 1 })).toBe("mở trên thiết bị khác (nghi làm hộ) 1");
    expect(integrityNote(undefined)).toBe("");
    expect(integrityNote({ fastAnswerCount: 9 })).toBe("");
    expect(fastAnswerNote({ fastAnswerCount: 6 }, 22)).toBe("");
    expect(fastAnswerNote({ fastAnswerCount: 7 }, 22)).toBe("trả lời rất nhanh 7/22 câu");
    expect(fastAnswerNote({ fastAnswerCount: 7 }, undefined)).toBe("");
  });
});

describe("needs attention first", () => {
  it("orders closed, stuck, away, working, handed in, never opened; by name within a group", () => {
    const rows = [
      row("Bình", "notstarted"),
      row("An", "completed"),
      row("Chi", "inprogress", "active"),
      row("Dũng", "inprogress", "away"),
      row("Em", "inprogress", "idle"),
      row("Giang", "inprogress", "left"),
      row("Ánh", "inprogress", "left"),
    ];
    expect(byAttention(rows).map((item) => item.name)).toEqual(["Ánh", "Giang", "Em", "Dũng", "Chi", "An", "Bình"]);
  });

  it("the Cần chú ý filter keeps only the running attempts that need a look", () => {
    const rows = [row("A", "inprogress", "left"), row("B", "inprogress", "away"), row("C", "inprogress", "active"), row("D", "completed"), row("E", "notstarted")];
    expect(rows.filter((item) => matchesFilter(item, "attention")).map((item) => item.name)).toEqual(["A", "B"]);
    expect(rows.filter((item) => matchesFilter(item, "notstarted")).map((item) => item.name)).toEqual(["E"]);
  });
});
