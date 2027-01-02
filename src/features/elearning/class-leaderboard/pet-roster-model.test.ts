import { describe, expect, it } from "vitest";

import { filterPetRoster, NO_FILTER, petRosterRows, petRosterSheet, speciesCounts } from "./pet-roster-model";

const classes = [
  { id: "c1", name: "4/1", leaderboardEnabled: true, grade: "4", academicYear: "2026", schoolName: "Trường A" },
  { id: "c2", name: "4/1", leaderboardEnabled: true, grade: "4", academicYear: "2026", schoolName: "Trường B" },
];
const at = "2026-12-20T18:00:00Z";
const an = { studentId: "an", name: "Lê Văn An", companion: "rong", resting: "tho", species: [{ species: "tho", firstAt: at }, { species: "ronglua", firstAt: at }],
  eggs: [{ rarity: "B", warmth: 12, need: 30, incubating: true }], lastWarmAt: at };
const rows = petRosterRows([
  { studentId: "binh", name: "Đỗ Bình", classId: "c1", companion: null, resting: null, species: [], eggs: [{ rarity: null, warmth: 20, need: 20, incubating: true }], lastWarmAt: null },
  { ...an, classId: "c2" },
  { ...an, classId: "c1" },
], classes);

describe("PET roster", () => {
  it("sorts by school, class and given name", () => {
    expect(rows.map((row) => `${row.schoolName} ${row.name}`)).toEqual(["Trường A Lê Văn An", "Trường A Đỗ Bình", "Trường B Lê Văn An"]);
  });

  it("filters by school, tier, species and name; tier and species must match the same PET", () => {
    const names = (filter: object) => filterPetRoster(rows, { ...NO_FILTER, ...filter }).map((row) => row.classId + row.studentId);
    expect(names({ school: "Trường B" })).toEqual(["c2an"]);
    expect(names({ tier: "A" })).toEqual(["c1an", "c2an"]);
    expect(names({ tier: "S" })).toEqual([]);
    expect(names({ tier: "A", species: "tho" })).toEqual([]);
    expect(filterPetRoster(rows, { ...NO_FILTER, tier: "A" })[0]?.species.map((pet) => pet.species)).toEqual(["ronglua"]);
    expect(names({ search: " đỗ" })).toEqual(["c1binh"]);
  });

  it("counts a student of two classes once, rarest species first", () => {
    expect(speciesCounts(rows).map((kind) => [kind.key, kind.count])).toEqual([["ronglua", 1], ["tho", 1]]);
  });

  it("exports one line per PET and keeps students without one", () => {
    const sheet = petRosterSheet(rows.slice(0, 2));
    expect(sheet).toHaveLength(4);
    expect(sheet[1]).toEqual(["Trường A", "4/1", "Lê Văn An", "Thỏ trắng", "Thường", "21/12/2026", "Đang nghỉ", "Trứng Hiếm 12°/30°, đang ấp", "21/12/2026"]);
    expect(sheet[3]?.[3]).toBe("Chưa mở trứng nào");
    expect(sheet[3]?.slice(-2)).toEqual(["Trứng đầu tiên 20°/20°, đủ ấm", ""]);
  });
});
