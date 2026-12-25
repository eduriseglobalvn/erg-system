import { ADVICE, ASLEEP, DAY, DUE, DUE_MANY, EGG_READY, EXP, EXP_NEAR, FED, GREET, HAPPY, HUNGRY, HUNGRY_HAVE, HUNGRY_NONE, type Line, PERSONA, SAD, SLEEPY, SPECIES_TALK, STREAK, STREAK_LONG, TAP } from "@/features/elearning/student-pet/pet-lines";
import type { PetClip, PetMood } from "@/features/elearning/student-pet/pet-model";

/** One thing the floating PET does by itself: a gesture, with a line in its speech bubble when it talks. */
export type PetAct = { clip: PetClip; text?: string };
/** species picks the PET's character; dueCount: assignments due today; eggReady: a bought egg waits to be opened; day: weekday, 0 = Sunday. student: the given name the PET calls the student by ("" when unknown). name: the PET's own name. */
export type TalkContext = { mood: PetMood; name: string; student: string; dueToday: boolean; streak: number; expToNext: number | null; seeds: number; hour: number; species?: string | null; dueCount?: number; day?: number; eggReady?: boolean };

export const TALK_MS = 6000;
export const PLAY_MS = 3200;
/** How many of its last lines the PET will not repeat. */
export const RECENT_LINES = 30;
/** Pause between two acts of an idle PET. */
export const ACT_GAP_MS: [number, number] = [7_000, 15_000];
/** Gestures a happy PET plays between its lines. */
const PLAY_CLIPS: PetClip[] = ["wave", "dance", "clap", "jump", "think", "surprised", "cheer", "bow"];

/** "Nguyễn Văn An" is called "An": a Vietnamese given name is the last word. */
export const givenName = (fullName: string | null | undefined) => (fullName ?? "").trim().split(/\s+/).pop() ?? "";

const fill = (text: string, c: TalkContext, n?: number) =>
  text
    .replaceAll("{Hey}", c.student ? `${c.student} ơi` : "Bạn ơi")
    .replaceAll("{You}", c.student || "Bạn")
    .replaceAll("{you}", c.student || "bạn")
    .replaceAll("{pet}", c.name)
    .replaceAll("{n}", String(n ?? ""));
const acts = (lines: readonly Line[], c: TalkContext, n?: number): PetAct[] => lines.map(([clip, text]) => ({ clip, text: fill(text, c, n) }));
const talkOf = (c: TalkContext) => SPECIES_TALK[c.species ?? ""] ?? SPECIES_TALK.cu;
const period = (hour: number) => (hour < 11 ? "morning" : hour < 14 ? "noon" : hour < 18 ? "afternoon" : "evening");

/** What a happy PET should bring up before small talk: work due today, a level within reach. */
export function urgentLines(c: TalkContext): PetAct[] {
  if (c.mood !== "happy") return [];
  const due = c.dueToday ? [...acts(DUE, c), ...((c.dueCount ?? 1) >= 2 ? acts(DUE_MANY, c, c.dueCount) : [])] : [];
  const first = c.eggReady ? [...acts(EGG_READY, c), ...due] : due;
  return c.expToNext != null && c.expToNext <= 20 ? [...first, ...acts(EXP_NEAR, c, c.expToNext)] : first;
}

/** Everything the PET could say by itself right now; its mood decides the whole list. */
export function talkLines(c: TalkContext): PetAct[] {
  const { persona, own } = talkOf(c);
  if (c.mood === "asleep") return acts(ASLEEP, c);
  if (c.mood === "sleepy") return acts(SLEEPY, c);
  if (c.mood === "sad") return acts(SAD, c);
  if (c.mood === "hungry") return [...acts(HUNGRY, c), ...acts(PERSONA[persona].hungry, c), ...(c.seeds > 0 ? acts(HUNGRY_HAVE, c, c.seeds) : acts(HUNGRY_NONE, c))];
  return [
    ...acts(GREET[period(c.hour)], c),
    ...acts(DAY[c.day ?? -1] ?? [], c),
    ...acts(HAPPY, c),
    ...acts(ADVICE, c),
    ...acts([...PERSONA[persona].happy, own], c),
    ...(c.streak >= 2 ? acts(STREAK, c, c.streak) : []),
    ...(c.streak >= 7 ? acts(STREAK_LONG, c, c.streak) : []),
    ...(c.expToNext != null ? acts(EXP, c, c.expToNext) : []),
    ...urgentLines(c),
  ];
}

/** What the PET says back when the student taps it. */
export function tapLines(c: TalkContext): PetAct[] {
  return c.mood === "happy" ? acts([...TAP, ...PERSONA[talkOf(c).persona].tap], c) : talkLines(c);
}

const pick = <T,>(list: readonly T[], random: () => number): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
/** Lines not said lately; all of them once every line has been said. */
const fresh = (lines: PetAct[], recent: readonly string[]) => {
  const unsaid = lines.filter((l) => !l.text || !recent.includes(l.text));
  return unsaid.length ? unsaid : lines;
};

/** The next idle act: a line most of the time, a silent gesture otherwise; an unhappy PET only asks for what it needs. recent: lines it said lately, not to be repeated. */
export function idleAct(c: TalkContext, random: () => number = Math.random, recent: readonly string[] = []): PetAct {
  if (c.mood === "happy" && random() >= 0.6) return { clip: pick(PLAY_CLIPS, random) };
  const urgent = fresh(urgentLines(c), recent);
  // Two times in five it reminds of what matters today instead of small talk.
  if (urgent.length && random() < 0.4) return pick(urgent, random);
  return pick(fresh(talkLines(c), recent), random);
}

export const tapAct = (c: TalkContext, random: () => number = Math.random, recent: readonly string[] = []): PetAct => pick(fresh(tapLines(c), recent), random);

/** "Nói tiếp": another line, never one said lately. */
export const chatAct = (c: TalkContext, recent: readonly string[] = [], random: () => number = Math.random): PetAct => pick(fresh(talkLines(c), recent), random);

/** Its thanks right after a meal. */
export const fedAct = (c: TalkContext, random: () => number = Math.random): PetAct => pick(acts(FED, c), random);
