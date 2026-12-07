import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { todayInput } from "@/domain/formatters/format-date";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

/** Same keys and order as the backend's species list. */
export const PET_SPECIES = [
  { key: "owl", name: "Cú mèo" },
  { key: "pig", name: "Heo con" },
  { key: "cat", name: "Mèo mướp" },
  { key: "dog", name: "Cún con" },
  { key: "rabbit", name: "Thỏ trắng" },
  { key: "panda", name: "Gấu trúc" },
  { key: "fox", name: "Cáo nhỏ" },
  { key: "penguin", name: "Chim cánh cụt" },
  { key: "hamster", name: "Hamster" },
  { key: "turtle", name: "Rùa xanh" },
  { key: "koala", name: "Koala" },
  { key: "tiger", name: "Hổ con" },
] as const;

export const PET_NAME_MAX = 20;
export const STAGE_NAMES = ["Mới nở", "Non", "Nhỡ", "Thiếu niên", "Lớn", "Huyền thoại"] as const;

export const speciesName = (key: string | null | undefined) => PET_SPECIES.find((s) => s.key === key)?.name ?? "PET";

export type PetMood = "sad" | "hungry" | "sleepy" | "happy";

export const MOOD_LABELS: Record<PetMood, string> = { sad: "Đang buồn", hungry: "Đang đói", sleepy: "Đang ngủ", happy: "Đang vui" };

/** Sad (a missed assignment) wins, then hungry, then asleep 21:30-06:00 local time. */
export function petMood(pet: Pick<StudentPet, "sad" | "fullness">, now: Date = new Date()): PetMood {
  if (pet.sad) return "sad";
  if (pet.fullness < 30) return "hungry";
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
export const HATCH_WARMTH = 30;

/** Hand-ins still needed at the best rate (+2° each) to hatch. */
export const handInsToHatch = (warmth: number) => Math.max(0, Math.ceil((HATCH_WARMTH - warmth) / 2));

/** Progress inside the current stage, 0..100 (100 at the last stage). */
export function stageProgress(pet: Pick<StudentPet, "growth" | "stageFrom" | "nextStageAt">): number {
  if (pet.nextStageAt == null) return 100;
  return Math.round(((pet.growth - pet.stageFrom) / (pet.nextStageAt - pet.stageFrom)) * 100);
}

/** "+20°", "−10°"; growth and seeds read "+8 lớn", "+3 hạt". */
export function signed(value: number, unit = ""): string {
  return `${value < 0 ? "−" : "+"}${Math.abs(value)}${unit}`;
}

const hiddenKey = (accountId: string) => `erg.student-pet.hidden.${accountId}`;

/** "Ẩn hôm nay": the floating PET stays hidden until the local date changes. */
export const isHiddenToday = (accountId: string) => getPersistedJsonValue<string | null>(hiddenKey(accountId), null) === todayInput();

export const hideToday = (accountId: string) => setPersistedJsonValue(hiddenKey(accountId), todayInput());
