import { foldSearchText } from "@/domain/formatters/search-text";
import { formatDateViHcm } from "@/domain/formatters/format-date";
import { givenName } from "@/domain/formatters/format-initials";
import type { LeaderboardClass, PetRosterStudent } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { PET_SPECIES, speciesName, tierOf, TIER_LABELS, type PetTier } from "@/features/elearning/student-pet/pet-model";

export type PetRosterRow = PetRosterStudent & { className: string; schoolName: string };
export type PetRosterFilter = { school: string; classId: string; tier: PetTier | ""; species: string; search: string };
export const NO_FILTER: PetRosterFilter = { school: "", classId: "", tier: "", species: "", search: "" };

const vi = (a: string, b: string) => a.localeCompare(b, "vi", { numeric: true });

/** By school, class, then given name, the way a Vietnamese class list reads. */
export function petRosterRows(students: readonly PetRosterStudent[], classes: readonly LeaderboardClass[]): PetRosterRow[] {
  const byId = new Map(classes.map((item) => [item.id, item]));
  return students
    .map((student) => ({ ...student, className: byId.get(student.classId)?.name || student.classId, schoolName: byId.get(student.classId)?.schoolName ?? "" }))
    .sort((a, b) => vi(a.schoolName, b.schoolName) || vi(a.className, b.className) || vi(givenName(a.name), givenName(b.name)) || vi(a.name ?? "", b.name ?? ""));
}

/** With a tier or species picked, only the matching PETs of each student are kept, and students without one drop out. */
export function filterPetRoster(rows: readonly PetRosterRow[], filter: PetRosterFilter): PetRosterRow[] {
  const search = foldSearchText(filter.search);
  const kept = rows.filter((row) =>
    (!filter.school || row.schoolName === filter.school)
    && (!filter.classId || row.classId === filter.classId)
    && (!search || foldSearchText(row.name ?? "").includes(search)));
  if (!filter.tier && !filter.species) return kept;
  return kept
    .map((row) => ({ ...row, species: row.species.filter((pet) => (!filter.tier || tierOf(pet.species) === filter.tier) && (!filter.species || pet.species === filter.species)) }))
    .filter((row) => row.species.length > 0);
}

/** Students per species, each counted once even when listed in two classes; rarest first, species nobody has left out. */
export function speciesCounts(rows: readonly PetRosterRow[]) {
  return PET_SPECIES
    .map((kind) => ({ ...kind, count: new Set(rows.filter((row) => row.species.some((pet) => pet.species === kind.key)).map((row) => row.studentId)).size }))
    .filter((kind) => kind.count > 0)
    .reverse();
}

export const petState = (row: PetRosterStudent, species: string) => (species === row.companion ? "Đang nuôi" : species === row.resting ? "Đang nghỉ" : "Đã có");

/** "Trứng Hiếm 12°/30°, đang ấp" for each egg not hatched yet; the first egg has no rarity. */
export const eggText = (egg: PetRosterStudent["eggs"][number]) =>
  `${egg.rarity ? `Trứng ${TIER_LABELS[egg.rarity as PetTier] ?? egg.rarity}` : "Trứng đầu tiên"} ${egg.warmth}°/${egg.need}°${egg.warmth >= egg.need ? ", đủ ấm" : egg.incubating ? ", đang ấp" : ""}`;

/** One line per student and PET; a student without any keeps one line, so the file is also the class list. */
export function petRosterSheet(rows: readonly PetRosterRow[]): (string | number)[][] {
  return [
    ["Trường", "Lớp", "Học sinh", "PET", "Độ hiếm", "Ngày mở", "Tình trạng", "Trứng chưa nở", "Ấm thêm lần cuối"],
    ...rows.flatMap((row) => {
      const who = [row.schoolName, row.className, row.name ?? ""];
      const eggs = [row.eggs.map(eggText).join("; "), row.lastWarmAt ? formatDateViHcm(row.lastWarmAt) : ""];
      return row.species.length
        ? row.species.map((pet) => {
          const tier = tierOf(pet.species);
          return [...who, speciesName(pet.species), tier ? TIER_LABELS[tier] : "", formatDateViHcm(pet.firstAt), petState(row, pet.species), ...eggs];
        })
        : [[...who, "Chưa mở trứng nào", "", "", "", ...eggs]];
    }),
  ];
}
