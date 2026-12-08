import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { todayInput } from "@/domain/formatters/format-date";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

/** Same keys and order as the backend's species list; the trait is the collection board's one-liner. */
export const PET_SPECIES = [
  { key: "owl", name: "Cú mèo", trait: "Chăm chỉ, học khuya" },
  { key: "pig", name: "Heo con", trait: "Ham ăn, vui vẻ" },
  { key: "cat", name: "Mèo mướp", trait: "Tò mò, nhanh nhẹn" },
  { key: "dog", name: "Cún con", trait: "Trung thành, hay nhắc bài" },
  { key: "rabbit", name: "Thỏ trắng", trait: "Thích nộp bài sớm" },
  { key: "panda", name: "Gấu trúc", trait: "Điềm tĩnh, cẩn thận" },
  { key: "fox", name: "Cáo nhỏ", trait: "Lanh lợi, thích câu khó" },
  { key: "penguin", name: "Chim cánh cụt", trait: "Kiên trì, không bỏ bài" },
  { key: "hamster", name: "Hamster", trait: "Tích hạt, chăm luyện tập" },
  { key: "turtle", name: "Rùa con", trait: "Chậm mà chắc" },
  { key: "koala", name: "Koala", trait: "Hiền, ngủ đúng giờ" },
  { key: "tiger", name: "Hổ con", trait: "Mạnh mẽ, thích kiểm tra" },
  { key: "elephant", name: "Voi con", trait: "Trí nhớ tốt, ôn bài kỹ" },
  { key: "lion", name: "Sư tử con", trait: "Dũng cảm, dám thử câu khó" },
  { key: "monkey", name: "Khỉ con", trait: "Nhanh tay, ham học hỏi" },
  { key: "bear", name: "Gấu nâu", trait: "Khỏe, làm bài đều đặn" },
  { key: "deer", name: "Hươu sao", trait: "Nhẹ nhàng, cẩn thận" },
  { key: "frog", name: "Ếch xanh", trait: "Nhảy nhanh qua từng câu" },
  { key: "duck", name: "Vịt con", trait: "Vui vẻ, đi học đúng giờ" },
  { key: "dragon", name: "Rồng con", trait: "Hiếm, dành cho người bền bỉ" },
] as const;

export const PET_NAME_MAX = 20;
export const STAGE_NAMES = ["Mới nở", "Non", "Nhỡ", "Thiếu niên", "Lớn", "Huyền thoại"] as const;
export const STAGE_SHORT = ["Mới nở", "Non", "Nhỡ", "Th.niên", "Lớn", "H.thoại"] as const;
/** PetEngine.STAGE_FROM and STAGE_BONUS. */
export const STAGE_FROM = [0, 40, 140, 340, 640, 1040] as const;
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

/** One line the PET says in the care panel. */
export function petLine(mood: PetMood): string {
  switch (mood) {
    case "sad": return "Mình buồn vì có bài bị bỏ. Nộp bài tiếp theo là mình vui lại.";
    case "hungry": return "Mình đói rồi, cho mình 1 hạt nhé.";
    case "sleepy": return "Khuya rồi, mình ngủ đây. Mai học tiếp nhé.";
    default: return "Làm bài sớm với mình nhé!";
  }
}

/** The egg hatches at this warmth (PetEngine.HATCH). */
export const HATCH_WARMTH = 50;

/** Days still needed to hatch when every day has a hand-in (+1°) that keeps the streak (+1°). */
export const daysToHatch = (warmth: number) => Math.max(0, Math.ceil((HATCH_WARMTH - warmth) / 2));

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

/** "+20°", "−10°"; growth and seeds read "+8 lớn", "+3 hạt". */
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
