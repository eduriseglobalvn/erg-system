import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";
import type { PetEgg, StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { todayInput } from "@/domain/formatters/format-date";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

export type PetTier = "C" | "B" | "A" | "S";
export const TIER_LABELS: Record<PetTier, string> = { C: "Thường", B: "Hiếm", A: "Sử thi", S: "Huyền thoại" };

/** The 32 species of the 3D set (PetEngine.SPECIES); keys are also the model files in public/pets3d. A hatched egg can become any of them. */
export const PET_SPECIES = [
  { key: "cu", name: "Cú mèo nâu", tier: "C" },
  { key: "meo", name: "Mèo mướp", tier: "C" },
  { key: "tho", name: "Thỏ trắng", tier: "C" },
  { key: "shiba", name: "Cún Shiba", tier: "C" },
  { key: "chuot", name: "Chuột", tier: "C" },
  { key: "heo", name: "Heo", tier: "C" },
  { key: "gian", name: "Gián", tier: "C" },
  { key: "coc", name: "Cóc Tài Lộc", tier: "C" },
  { key: "canhcut", name: "Chim cánh cụt", tier: "C" },
  { key: "caotuyet", name: "Cáo tuyết", tier: "B" },
  { key: "gautrucdo", name: "Gấu trúc đỏ", tier: "B" },
  { key: "soi", name: "Sói xám", tier: "B" },
  { key: "huou", name: "Hươu sao", tier: "B" },
  { key: "trau", name: "Trâu", tier: "B" },
  { key: "ngua", name: "Ngựa", tier: "B" },
  { key: "khi", name: "Khỉ", tier: "B" },
  { key: "ga", name: "Gà trống", tier: "B" },
  { key: "cachep", name: "Cá Chép Đỏ", tier: "B" },
  { key: "en", name: "Én Xuân", tier: "B" },
  { key: "socbay", name: "Sóc bay", tier: "B" },
  { key: "hotrang", name: "Hổ trắng", tier: "A" },
  { key: "ronglua", name: "Rồng lửa", tier: "A" },
  { key: "daibang", name: "Đại bàng vàng", tier: "A" },
  { key: "sutu", name: "Sư tử", tier: "A" },
  { key: "ran", name: "Rắn ngọc", tier: "A" },
  { key: "de", name: "Dê vàng", tier: "A" },
  { key: "camap", name: "Cá mập con", tier: "A" },
  { key: "cong", name: "Công Ngũ Sắc", tier: "A" },
  { key: "phuonghoang", name: "Hỏa Phượng Hoàng", tier: "S" },
  { key: "thanhlong", name: "Thanh Long Thần", tier: "S" },
  { key: "cuuvi", name: "Cửu Vĩ Thiên Hồ", tier: "S" },
  { key: "kylan", name: "Kim Kỳ Lân", tier: "S" },
  { key: "bachho", name: "Bạch Hổ Lôi Thần", tier: "S" },
  { key: "langbang", name: "Băng Lang Vương", tier: "S" },
  { key: "huyenvu", name: "Huyền Vũ", tier: "S" },
  { key: "lacdieu", name: "Lạc Điểu Thần", tier: "S" },
  { key: "nien", name: "Niên Thú", tier: "S" },
] as const satisfies ReadonlyArray<{ key: string; name: string; tier: PetTier }>;

/** PetEngine.TET: these hatch only from the Tết egg, and no other egg holds them. */
const TET_KEYS: ReadonlySet<string> = new Set(["coc", "cachep", "en", "cong", "nien"]);
export const isTet = (key: string) => TET_KEYS.has(key);
/** The species of the eggs sold all year. */
export const YEAR_SPECIES = PET_SPECIES.filter((s) => !isTet(s.key));
export const TET_SPECIES = PET_SPECIES.filter((s) => isTet(s.key));
/** PetEngine.TET_FROM and TET_TO, both days included. */
export const TET_SALE = { from: "2027-01-18", to: "2027-02-14" } as const;
export const tetOnSale = (day = todayInput()) => day >= TET_SALE.from && day <= TET_SALE.to;


export type PetMotion = "idle" | "nod" | "happy" | "sad" | "shake" | "fast" | "yawn" | "remind" | "combo" | "eat" | "sleep" | "hungry";
/** Every animation in a model file (public/pets3d/<species>.glb). */
export type PetClip = "idle" | "wave" | "cheer" | "encourage" | "comfort" | "talk" | "beg" | "eat" | "sad" | "hungry" | "sleep" | "clap" | "yes" | "no" | "think" | "surprised" | "shy" | "dance" | "bow" | "point" | "run" | "walk" | "jump" | "climb";
/** The animation that plays each motion. */
export const MOTION_CLIP: Record<PetMotion, PetClip> = { idle: "idle", nod: "yes", happy: "cheer", sad: "sad", shake: "no", fast: "run", yawn: "think", remind: "encourage", combo: "dance", eat: "eat", sleep: "sleep", hungry: "hungry" };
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
/** A PET hatches fully formed (owner, 25/12/2026): its six levels change its size, its XP bonus and a legendary's effects, never its shape. */
export const STAGE_COUNT = 6;
/** What a level adds besides the XP bonus; legendary: only for the legendary tier. */
export const STAGE_UNLOCKS: readonly { text: string; legendary?: string }[] = [
  { text: "Có ngay khi nở", legendary: "Vòng sáng dưới chân" },
  { text: "Tự đi dạo quanh màn hình" },
  { text: "Lớn thêm" },
  { text: "Lớn thêm" },
  { text: "Tỏa sáng", legendary: "Hào quang đầy đủ" },
  { text: "Kích thước tối đa, tỏa sáng mạnh", legendary: "Hiệu ứng bùng nổ khi vui" },
];
/** PetEngine.STAGE_FROM and STAGE_BONUS. */
export const STAGE_FROM = [0, 50, 150, 400, 900, 1800] as const;
export const STAGE_BONUS = [3, 5, 8, 10, 12, 15] as const;
/** "+5% XP · Tự đi dạo quanh màn hình": what reaching a level (1..6) gives this species. */
export function stageUnlock(stage: number, species: string | null | undefined): string {
  const unlock = STAGE_UNLOCKS[stage - 1];
  const legendary = PET_SPECIES.find((s) => s.key === species)?.tier === "S";
  return `+${STAGE_BONUS[stage - 1]}% XP · ${(legendary && unlock.legendary) || unlock.text}`;
}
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
export const moodMotion = (mood: PetMood): PetMotion => (mood === "sleepy" || mood === "asleep" ? "sleep" : mood === "sad" ? "sad" : mood === "hungry" ? "hungry" : "idle");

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

/** An egg warms up one degree a piece of work and one a streak day: "12°/30°". */
export const warmthText = (pet: Pick<StudentPet, "warmth" | "hatchWarmth">) => `${pet.warmth}°/${pet.hatchWarmth}°`;

/** PetEgg.rarity holds a PetTier; anything else shows as a common egg. */
export const eggTier = (rarity: string): PetTier => (rarity in TIER_LABELS ? (rarity as PetTier) : "C");
/** The art folder in public/pets/egg; null for the first egg, which has no element. */
export const eggArt = (pet: Pick<StudentPet, "eggElement" | "eggRarity">) => (pet.eggElement && pet.eggRarity ? `${pet.eggElement}_${pet.eggRarity}` : null);

/** The shop's rarity colours name the same four steps. */
export const TIER_PAINT = { C: "common", B: "rare", A: "epic", S: "legend" } as const;
export const tierPaint = (tier: PetTier) => ergPetShopTokens.rarity[TIER_PAINT[tier]];
/** One picture a rarity for the eggs that keep their element until the hatch. */
export const TIER_EGG: Record<PetTier, string> = { C: "gio_C", B: "nuoc_B", A: "lua_A", S: "anhsang_S" };
export const eggReady = (egg: Pick<PetEgg, "warmth" | "need">) => egg.warmth >= egg.need;
/** Still at its first step, a climbing egg can hold any rarity: it looks like the random egg on sale. */
const unknownYet = (egg: PetEgg) => egg.climbs && egg.rarity === "C" && !eggReady(egg);
/** The red and gold egg: the Tết one keeps it at every step. */
export const TET_EGG_ART = "lua_B";
export const boughtEggArt = (egg: PetEgg) => (egg.tet ? TET_EGG_ART : egg.element ? `${egg.element}_${egg.rarity}` : unknownYet(egg) ? "random" : TIER_EGG[eggTier(egg.rarity)]);
/** What the student knows of an egg: a climbing one is only sure of the step it reached. */
export const eggLabel = (egg: PetEgg): string => (egg.tet ? `Tết · ${stepLabel(egg)}` : stepLabel(egg));
function stepLabel(egg: PetEgg): string {
  if (unknownYet(egg)) return "Chưa rõ hạng";
  const label = TIER_LABELS[eggTier(egg.rarity)];
  return egg.climbs && egg.rarity !== "S" && !eggReady(egg) ? `Từ ${label} trở lên` : label;
}

const climbSeenKey = (accountId: string) => `erg.student-pet.climb-seen.${accountId}`;
/** The climbing egg that reached a rarity the student was not told about yet. */
export function newClimb(accountId: string, eggs: readonly PetEgg[]): PetEgg | null {
  const seen = getPersistedJsonValue<Record<string, string>>(climbSeenKey(accountId), {});
  return eggs.find((egg) => egg.climbs && egg.rarity !== "C" && seen[egg.id] !== egg.rarity) ?? null;
}
export const markClimbsSeen = (accountId: string, eggs: readonly PetEgg[]) =>
  setPersistedJsonValue(climbSeenKey(accountId), Object.fromEntries(eggs.filter((egg) => egg.climbs).map((egg) => [egg.id, egg.rarity])));

/** PetEngine: degrees to hatch by rarity, and the random egg's odds in percent (public). */
export const EGG_NEED: Record<PetTier, number> = { C: 20, B: 30, A: 40, S: 60 };
export const EGG_ODDS: Record<PetTier, number> = { C: 60, B: 28, A: 10, S: 2 };
/** PetEngine.odds: an EGG_LEGEND event multiplies the Legendary share and takes the extra from Common. */
export const eggOdds = (legend = 1): Record<PetTier, number> => {
  const s = Math.round(EGG_ODDS.S * legend * 100) / 100;
  return { ...EGG_ODDS, S: s, C: Math.round((EGG_ODDS.C - (s - EGG_ODDS.S)) * 100) / 100 };
};
/** PetEngine.draw: the share of one species among the eggs of its rarity, in percent; factor is an EGG_SPECIES event's. Null for an unknown or a Tết species, which has no event. */
export function speciesShare(key: string | null | undefined, factor = 1): number | null {
  const tier = YEAR_SPECIES.find((s) => s.key === key)?.tier;
  if (!tier) return null;
  return (100 * factor) / (YEAR_SPECIES.filter((s) => s.tier === tier).length - 1 + factor);
}
export const EGG_SLOTS = 5;
/** PETs on the screen at once. */
export const PETS_SHOWN = 2;

/** One PET the student has; id null: the one being raised. */
export type MyPet = { id: string | null; species: string; name: string | null; stage: number; shown: boolean };
/** Every hatched PET, the one being raised first. */
export const myPets = (pet: Pick<StudentPet, "hatched" | "species" | "name" | "stage" | "shown" | "kept">): MyPet[] => [
  ...(pet.hatched && pet.species ? [{ id: null, species: pet.species, name: pet.name ?? null, stage: pet.stage, shown: pet.shown }] : []),
  ...pet.kept.map((k) => ({ id: k.id, species: k.species, name: k.name ?? null, stage: k.stage, shown: k.shown })),
];
/** Eggs on sale (backend WalletEngine.EGGS holds the prices that count). */
export const EGG_OFFERS = {
  random: { key: "egg_random", name: "Trứng ngẫu nhiên", coins: 400, gems: 0 },
  tet: { key: "egg_tet", name: "Trứng Tết", coins: 600, gems: 0 },
  common: { key: "egg_c", name: "Trứng Thường", coins: 250, gems: 0 },
  rare: { key: "egg_b", name: "Trứng Hiếm", coins: 900, gems: 0 },
  epic: { key: "egg_a", name: "Trứng Sử thi", coins: 0, gems: 5 },
} as const;
export type EggOffer = (typeof EGG_OFFERS)[keyof typeof EGG_OFFERS];
/** Egg slots in use: the bought eggs plus the first place's egg while it has not hatched. */
export const eggsHeld = (pet: Pick<StudentPet, "hatched" | "eggs">) => pet.eggs.length + (pet.hatched ? 0 : 1);

/** PetEngine.STARTER: the first species choice is free among these; later eggs draw at random on the server. */
export const FIRST_PICKS: readonly string[] = ["hotrang", "ronglua", "daibang", "sutu"];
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
/** Wearables on sale (backend WalletEngine.ITEMS holds the prices that count); each is a set of meshes in the model file, materials wear_<key>_<colour>. */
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
/** Off sale since 30/12/2026; old purchases still show in the coin history. */
const WEEKLY_EGG = { key: "egg_week", name: "Trứng tuần" };
export const itemName = (key: string | null | undefined) => (key === FOOD.key ? "Thức ăn" : [...SHOP_ITEMS, ...Object.values(EGG_OFFERS), WEEKLY_EGG].find((i) => i.key === key)?.name ?? "Món đồ");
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
