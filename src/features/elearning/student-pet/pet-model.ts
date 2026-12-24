import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { todayInput } from "@/domain/formatters/format-date";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

export type PetTier = "C" | "B" | "A" | "S";
export const TIER_LABELS: Record<PetTier, string> = { C: "Thường", B: "Hiếm", A: "Sử thi", S: "Huyền thoại" };

/** The 18 species of the 3D set (PetEngine.SPECIES); keys are also the art folders in public/pets. A hatched egg can become any of them. */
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
  { key: "phuonghoang", name: "Hỏa Phượng Hoàng", tier: "S" },
  { key: "thanhlong", name: "Thanh Long Thần", tier: "S" },
  { key: "cuuvi", name: "Cửu Vĩ Thiên Hồ", tier: "S" },
  { key: "kylan", name: "Kim Kỳ Lân", tier: "S" },
  { key: "bachho", name: "Bạch Hổ Lôi Thần", tier: "S" },
  { key: "langbang", name: "Băng Lang Vương", tier: "S" },
] as const satisfies ReadonlyArray<{ key: string; name: string; tier: PetTier }>;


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
export const STAGE_FROM = [0, 50, 150, 400, 900, 1800] as const;
export const STAGE_BONUS = [3, 5, 8, 10, 12, 15] as const;
/** PetEngine: a perfect hand-in's EXP, and the EXP self-study gives in one day. */
export const HAND_IN_EXP_MAX = 20;
export const PRACTICE_EXP_PER_DAY = 10;
/** Perfect hand-ins that cover {@code exp}. */
export const handInsToNext = (exp: number) => Math.max(1, Math.ceil(exp / HAND_IN_EXP_MAX));
/** PetEngine: below this the PET is hungry; 0% for this many days and it sleeps until the next hand-in, which wakes it at WAKE_FULLNESS. */
export const HUNGRY_BELOW = 30;
export const SLEEP_AFTER_DAYS = 3;
export const WAKE_FULLNESS = 50;

export const speciesName = (key: string | null | undefined) => PET_SPECIES.find((s) => s.key === key)?.name ?? "PET";
export const petName = (pet: { name?: string | null; species?: string | null }) => pet.name || speciesName(pet.species);
/** "1.040" */
export const viNumber = (value: number) => value.toLocaleString("vi-VN");

export type PetMood = "asleep" | "sad" | "hungry" | "sleepy" | "happy";

export const MOOD_LABELS: Record<PetMood, string> = { asleep: "Đang ngủ đông", sad: "Đang buồn", hungry: "Đang đói", sleepy: "Đang ngủ", happy: "Đang vui" };

/** The long sleep of a starved PET wins, then sad (a missed assignment), then hungry, then the night's sleep 21:30-06:00 local time. */
export function petMood(pet: Pick<StudentPet, "sad" | "fullness"> & { hungryDays?: number }, now: Date = new Date()): PetMood {
  if ((pet.hungryDays ?? 0) >= SLEEP_AFTER_DAYS) return "asleep";
  if (pet.sad) return "sad";
  if (pet.fullness < HUNGRY_BELOW) return "hungry";
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes >= 21 * 60 + 30 || minutes < 6 * 60 ? "sleepy" : "happy";
}

/** What the PET does when nothing else is going on. */
export const moodMotion = (mood: PetMood): PetMotion => (mood === "sleepy" || mood === "asleep" ? "sleep" : mood === "sad" ? "sad" : "idle");

/** One line the PET says in the care panel. */
export function petLine(mood: PetMood): string {
  switch (mood) {
    case "asleep": return "Mình ngủ đông vì đói lâu quá. Nộp 1 bài là mình thức dậy.";
    case "sad": return "Mình buồn vì có bài bị bỏ. Nộp bài tiếp theo là mình vui lại.";
    case "hungry": return "Mình đói rồi, cho mình 1 hạt nhé.";
    case "sleepy": return "Khuya rồi, mình ngủ đây. Mai học tiếp nhé.";
    default: return "Làm bài sớm với mình nhé!";
  }
}

/** An egg warms up with correct answers: "12/30 câu đúng". */
export const warmthText = (pet: Pick<StudentPet, "warmth" | "hatchWarmth">) => `${pet.warmth}/${pet.hatchWarmth} câu đúng`;

const ELEMENT_LABELS: Record<string, string> = { gio: "Gió", dat: "Đất", lua: "Lửa", nuoc: "Nước", sam: "Sấm", anhsang: "Ánh sáng" };
export const elementLabel = (element: string) => ELEMENT_LABELS[element] ?? element;
/** PetEgg.rarity holds a PetTier; anything else shows as a common egg. */
export const eggTier = (rarity: string): PetTier => (rarity in TIER_LABELS ? (rarity as PetTier) : "C");
/** The art folder in public/pets/egg; null for the first egg, which has no element. */
export const eggArt = (pet: Pick<StudentPet, "eggElement" | "eggRarity">) => (pet.eggElement && pet.eggRarity ? `${pet.eggElement}_${pet.eggRarity}` : null);

/** PetEngine: correct answers to hatch by rarity, and the random egg's odds in percent (public). */
export const EGG_NEED: Record<PetTier, number> = { C: 30, B: 45, A: 60, S: 100 };
export const EGG_ODDS: Record<PetTier, number> = { C: 60, B: 28, A: 10, S: 2 };
export const EGG_SLOTS = 3;
export const PET_PLACES = 2;
/** Eggs on sale (backend WalletEngine.EGGS holds the prices that count). */
export const EGG_OFFERS = {
  random: { key: "egg_random", name: "Trứng ngẫu nhiên", coins: 150, gems: 0 },
  common: { key: "egg_c", name: "Trứng Thường", coins: 150, gems: 0 },
  rare: { key: "egg_b", name: "Trứng Hiếm", coins: 400, gems: 0 },
  epic: { key: "egg_a", name: "Trứng Sử thi", coins: 0, gems: 3 },
  weekly: { key: "egg_week", name: "Trứng tuần", coins: 400, gems: 0 },
} as const;
export type EggOffer = (typeof EGG_OFFERS)[keyof typeof EGG_OFFERS];
/** Egg slots in use: the bought eggs plus the first place's egg while it has not hatched. */
export const eggsHeld = (pet: Pick<StudentPet, "hatched" | "eggs">) => pet.eggs.length + (pet.hatched ? 0 : 1);

/** Board "Lâu không làm bài": how many times a day the PET waves when work is due today and not opened yet. */
const REMINDERS: Record<PetTier, number> = { C: 0, B: 1, A: 2, S: Infinity };
const remindedKey = (accountId: string) => `erg.student-pet.reminded.${accountId}`;

/** Counts one reminder for today; false when the PET's tier has none left. */
export function takeReminder(accountId: string, species: string | null | undefined): boolean {
  const tier = tierOf(species);
  const saved = getPersistedJsonValue<{ day: string; count: number } | null>(remindedKey(accountId), null);
  const count = saved?.day === todayInput() ? saved.count : 0;
  if (!tier || count >= REMINDERS[tier]) return false;
  setPersistedJsonValue(remindedKey(accountId), { day: todayInput(), count: count + 1 });
  return true;
}

/** The first species choice is free among these; later eggs draw at random on the server. */
export const FIRST_PICK_TIER: PetTier = "A";
export const tierOf = (key: string | null | undefined): PetTier | null => PET_SPECIES.find((s) => s.key === key)?.tier ?? null;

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

/** "+18 EXP", "+3 hạt". */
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

const roamKey = (accountId: string) => `erg.student-pet.roam-off.${accountId}`;
/** The PET wanders by itself unless the student turned it off. */
export const roamOn = (accountId: string) => !getPersistedJsonValue<boolean>(roamKey(accountId), false);
export const setRoamOn = (accountId: string, on: boolean) => setPersistedJsonValue(roamKey(accountId), !on);
/** PetEngine stage from which the PET runs around. */
export const ROAM_FROM_STAGE = 2;

const giftSeenKey = (accountId: string) => `erg.student-pet.gift-seen.${accountId}`;
/** The comeback gift dialog shows once per gift (keyed by its time). */
export const giftSeen = (accountId: string, at: string) => getPersistedJsonValue<string | null>(giftSeenKey(accountId), null) === at;
export const markGiftSeen = (accountId: string, at: string) => setPersistedJsonValue(giftSeenKey(accountId), at);

export type WearSlot = "hat" | "face" | "neck" | "body";
export const SLOT_LABELS: Record<WearSlot, string> = { hat: "Mũ", face: "Kính", neck: "Cổ", body: "Áo" };
/** Wearables on sale (backend WalletEngine.ITEMS holds the prices that count); art in public/pets/wear/<key>. */
export const SHOP_ITEMS: readonly { key: string; name: string; slot: WearSlot; coins: number; gems: number }[] = [
  { key: "bow", name: "Nơ", slot: "hat", coins: 60, gems: 0 },
  { key: "len", name: "Mũ len", slot: "hat", coins: 80, gems: 0 },
  { key: "witch", name: "Mũ phù thủy", slot: "hat", coins: 180, gems: 0 },
  { key: "crown", name: "Vương miện", slot: "hat", coins: 0, gems: 2 },
  { key: "glass", name: "Kính", slot: "face", coins: 150, gems: 0 },
  { key: "scarf", name: "Khăn quàng", slot: "neck", coins: 70, gems: 0 },
  { key: "sweater", name: "Áo len", slot: "body", coins: 120, gems: 0 },
  { key: "cape", name: "Áo choàng", slot: "body", coins: 200, gems: 0 },
];
export const FOOD = { key: "food", coins: 10, gems: 0, fullness: 25 } as const;
export const itemName = (key: string | null | undefined) => (key === FOOD.key ? "Thức ăn" : [...SHOP_ITEMS, ...Object.values(EGG_OFFERS)].find((i) => i.key === key)?.name ?? "Món đồ");
export type ItemRarity = "common" | "rare" | "epic" | "legend";
export const RARITY_LABELS: Record<ItemRarity, string> = { common: "Thường", rare: "Hiếm", epic: "Sử thi", legend: "Huyền thoại" };
/** Shop frame colour by price: gems are legendary, 180+ xu epic, 120+ xu rare. */
export const itemRarity = (item: { coins: number; gems: number }): ItemRarity =>
  item.gems > 0 ? "legend" : item.coins >= 180 ? "epic" : item.coins >= 120 ? "rare" : "common";
export const itemPrice = (item: { coins: number; gems: number }) => (item.gems > 0 ? `${item.gems} ngọc` : `${item.coins} xu`);

/** The outfit after tapping an item: taken off when worn, else put on in place of its slot's item. */
export function toggleWorn(worn: readonly string[], key: string): string[] {
  if (worn.includes(key)) return worn.filter((k) => k !== key);
  const slot = SHOP_ITEMS.find((i) => i.key === key)?.slot;
  return [...worn.filter((k) => SHOP_ITEMS.find((i) => i.key === k)?.slot !== slot), key];
}

/**
 * The wear art is rendered on the common owl; a species drawn smaller in its frame needs it scaled down (around the feet, see PetFigure).
 * Per species, stage 1..6 (from the render pipeline's wear-scale.json).
 */
export const WEAR_SCALE: Record<string, readonly number[]> = {
  tho: [1, 1, 0.9795, 0.9322, 0.8919, 0.8602],
  caotuyet: [0.9406, 0.9279, 0.912, 0.8976, 0.8858, 0.8743],
  huou: [1, 1, 1, 0.9665, 0.9274, 0.8972],
  ronglua: [0.8407, 0.811, 0.7754, 0.745, 0.7211, 0.6986],
  daibang: [0.9223, 0.9062, 0.886, 0.8679, 0.8533, 0.8391],
  sutu: [0.9596, 0.9508, 0.9395, 0.9293, 0.9209, 0.9125],
  phuonghoang: [0.8407, 0.811, 0.7754, 0.745, 0.7211, 0.6986],
  thanhlong: [0.9048, 0.8854, 0.8614, 0.8402, 0.8231, 0.8067],
  cuuvi: [0.8261, 0.7943, 0.7565, 0.7244, 0.6994, 0.676],
  kylan: [0.9223, 0.9062, 0.886, 0.8679, 0.8533, 0.8261],
  bachho: [0.8559, 0.8284, 0.7953, 0.7667, 0.7442, 0.7228],
  langbang: [0.9406, 0.9279, 0.912, 0.8976, 0.8858, 0.8743],
};
