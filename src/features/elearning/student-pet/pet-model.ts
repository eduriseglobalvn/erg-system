import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { todayInput } from "@/domain/formatters/format-date";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

export type PetTier = "C" | "B" | "A" | "S";
export const TIER_LABELS: Record<PetTier, string> = { C: "Thường", B: "Hiếm", A: "Sử thi", S: "Huyền thoại" };

/** The 18 species of the 3D set; keys are the art folders in public/pets and the backend's species. */
export const PET_SPECIES = [
  { key: "cu", name: "Cú mèo nâu", tier: "C" },
  { key: "meo", name: "Mèo mướp", tier: "C" },
  { key: "tho", name: "Thỏ trắng", tier: "C" },
  { key: "shiba", name: "Cún Shiba", tier: "C" },
  { key: "caotuyet", name: "Cáo tuyết", tier: "B" },
  { key: "gautrucdo", name: "Gấu trúc đỏ", tier: "B" },
  { key: "soi", name: "Sói xám", tier: "B" },
  { key: "huou", name: "Hươu sao", tier: "B" },
  { key: "hotrang", name: "Hổ trắng", tier: "A" },
  { key: "ronglua", name: "Rồng lửa", tier: "A" },
  { key: "daibang", name: "Đại bàng vàng", tier: "A" },
  { key: "sutu", name: "Sư tử", tier: "A" },
  { key: "phuonghoang", name: "Phượng hoàng lửa", tier: "S" },
  { key: "thanhlong", name: "Thanh long", tier: "S" },
  { key: "cuuvi", name: "Cửu vĩ hồ", tier: "S" },
  { key: "kylan", name: "Kỳ lân", tier: "S" },
  { key: "bachho", name: "Bạch hổ thần", tier: "S" },
  { key: "langbang", name: "Lang băng", tier: "S" },
] as const satisfies ReadonlyArray<{ key: string; name: string; tier: PetTier }>;

/** PetEngine.STARTER: what a hatched egg can become until eggs carry a rarity. */
export const STARTER_SPECIES = PET_SPECIES.filter((s) => s.tier === "C");

export type PetMotion = "idle" | "nod" | "happy" | "sad" | "shake" | "fast" | "yawn" | "remind" | "combo" | "eat" | "sleep";
export type QuizEvent = "correct" | "wrong" | "fast" | "slow" | "combo";

/** Design board "PET phản ứng theo tier": the rarer the PET, the richer its reaction. */
const EVENT_MOTION: Record<QuizEvent, Record<PetTier, PetMotion>> = {
  correct: { C: "nod", B: "happy", A: "happy", S: "happy" },
  wrong: { C: "sad", B: "shake", A: "shake", S: "sad" },
  fast: { C: "nod", B: "fast", A: "fast", S: "fast" },
  slow: { C: "yawn", B: "yawn", A: "yawn", S: "remind" },
  combo: { C: "happy", B: "happy", A: "combo", S: "combo" },
};

export function eventMotion(species: string | null | undefined, event: QuizEvent): PetMotion {
  return EVENT_MOTION[event][PET_SPECIES.find((s) => s.key === species)?.tier ?? "C"];
}

export const PET_NAME_MAX = 20;
export const STAGE_NAMES = ["Mới nở", "Nhí", "Nhỡ", "Thiếu niên", "Trưởng thành", "Hoàn chỉnh"] as const;
export const STAGE_SHORT = ["Mới nở", "Nhí", "Nhỡ", "Th.niên", "Tr.thành", "H.chỉnh"] as const;
/** PetEngine.STAGE_FROM and STAGE_BONUS. */
export const STAGE_FROM = [0, 200, 600, 1400, 2800, 5000] as const;
export const STAGE_BONUS = [3, 5, 8, 10, 12, 15] as const;
/** PetEngine: below this the PET is hungry; 0% for this many days and it leaves. */
export const HUNGRY_BELOW = 30;
export const LEAVE_AFTER_DAYS = 3;

export const speciesName = (key: string | null | undefined) => PET_SPECIES.find((s) => s.key === key)?.name ?? "PET";
export const petName = (pet: { name?: string | null; species?: string | null }) => pet.name || speciesName(pet.species);
/** "1.040" */
export const viNumber = (value: number) => value.toLocaleString("vi-VN");

export type PetMood = "sad" | "hungry" | "sleepy" | "happy";

export const MOOD_LABELS: Record<PetMood, string> = { sad: "Đang buồn", hungry: "Đang đói", sleepy: "Đang ngủ", happy: "Đang vui" };

/** Sad (a missed assignment) wins, then hungry, then asleep 21:30-06:00 local time. */
export function petMood(pet: Pick<StudentPet, "sad" | "fullness">, now: Date = new Date()): PetMood {
  if (pet.sad) return "sad";
  if (pet.fullness < HUNGRY_BELOW) return "hungry";
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes >= 21 * 60 + 30 || minutes < 6 * 60 ? "sleepy" : "happy";
}

/** What the PET does when nothing else is going on. */
export const moodMotion = (mood: PetMood): PetMotion => (mood === "sleepy" ? "sleep" : mood === "sad" ? "sad" : "idle");

/** One line the PET says in the care panel. */
export function petLine(mood: PetMood): string {
  switch (mood) {
    case "sad": return "Mình buồn vì có bài bị bỏ. Nộp bài tiếp theo là mình vui lại.";
    case "hungry": return "Mình đói rồi, cho mình 1 hạt nhé.";
    case "sleepy": return "Khuya rồi, mình ngủ đây. Mai học tiếp nhé.";
    default: return "Làm bài sớm với mình nhé!";
  }
}

/** Steps of the egg's bar (PetEngine.HATCH); one fills per first hand-in scoring above 80%. */
export const HATCH_WARMTH = 10;

/** Growth inside the current stage, as the board's "23 / 100 điểm lớn"; null at the last stage. */
export function stageSpan(pet: Pick<StudentPet, "growth" | "stageFrom" | "nextStageAt">): { done: number; total: number } | null {
  if (pet.nextStageAt == null) return null;
  return { done: pet.growth - pet.stageFrom, total: pet.nextStageAt - pet.stageFrom };
}

/** Progress inside the current stage, 0..100 (100 at the last stage). */
export function stageProgress(pet: Pick<StudentPet, "growth" | "stageFrom" | "nextStageAt">): number {
  const span = stageSpan(pet);
  return span ? Math.round((span.done / span.total) * 100) : 100;
}

/** "+1 nấc", "+18 EXP", "+3 hạt". */
export function signed(value: number, unit = ""): string {
  return `${value < 0 ? "−" : "+"}${Math.abs(value)}${unit}`;
}

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The 7-day strip ending today: weekday label and whether a hand-in landed that day (streakDays are yyyy-MM-dd). */
export function streakWeek(streakDays: readonly string[], today: Date = new Date()) {
  const done = new Set(streakDays);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + i);
    return { day: iso(d), label: WEEKDAYS[d.getDay()], done: done.has(iso(d)), today: i === 6 };
  });
}

const hiddenKey = (accountId: string) => `erg.student-pet.hidden.${accountId}`;

/** "Ẩn hôm nay": the floating PET stays hidden until the local date changes. */
export const isHiddenToday = (accountId: string) => getPersistedJsonValue<string | null>(hiddenKey(accountId), null) === todayInput();

export const hideToday = (accountId: string) => setPersistedJsonValue(hiddenKey(accountId), todayInput());

const leftSeenKey = (accountId: string) => `erg.student-pet.left-seen.${accountId}`;

/** The "đã rời đi" dialog shows once per departure (keyed by its time). */
export const leftSeen = (accountId: string, at: string) => getPersistedJsonValue<string | null>(leftSeenKey(accountId), null) === at;

export const markLeftSeen = (accountId: string, at: string) => setPersistedJsonValue(leftSeenKey(accountId), at);
