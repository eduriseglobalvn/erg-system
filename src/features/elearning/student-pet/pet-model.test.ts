import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";

import { EGG_ODDS, eventMotion, itemRarity, moodMotion, PET_SPECIES, petMood, SHOP_ITEMS, signed, stageProgress, stageSpan, streakWeek, takeReminder, toggleWorn, warmthText, WEAR_SCALE } from "@/features/elearning/student-pet/pet-model";
import { newTrack, nextReaction, REACTION_EVENT } from "@/features/elearning/student-pet/quiz-pet-reactions";

const at = (h: number, m = 0) => new Date(2026, 11, 3, h, m);

describe("pet model", () => {
  it("shows an egg's warmth as correct answers", () => {
    expect(warmthText({ warmth: 12, hatchWarmth: 30 })).toBe("12/30 câu đúng");
    expect(Object.values(EGG_ODDS).reduce((sum, odds) => sum + odds, 0)).toBe(100);
  });

  describe("waving when work is due", () => {
    beforeEach(() => localStorage.clear());

    it("never, once, twice or at every opening, by tier", () => {
      const waves = (account: string, species: string | null) => [1, 2, 3].map(() => takeReminder(account, species));
      expect(waves("c", "meo")).toEqual([false, false, false]);
      expect(waves("b", "soi")).toEqual([true, false, false]);
      expect(waves("a", "sutu")).toEqual([true, true, false]);
      expect(waves("s", "kylan")).toEqual([true, true, true]);
      expect(waves("egg", null)).toEqual([false, false, false]);
    });
  });

  it("picks sad before hungry before asleep", () => {
    expect(petMood({ sad: true, fullness: 10 }, at(12))).toBe("sad");
    expect(petMood({ sad: true, fullness: 0, hungryDays: 3 }, at(12))).toBe("asleep");
    expect(petMood({ sad: false, fullness: 0, hungryDays: 2 }, at(12))).toBe("hungry");
    expect(petMood({ sad: false, fullness: 29 }, at(23))).toBe("hungry");
    expect(petMood({ sad: false, fullness: 80 }, at(21, 30))).toBe("sleepy");
    expect(petMood({ sad: false, fullness: 80 }, at(5, 59))).toBe("sleepy");
    expect(petMood({ sad: false, fullness: 80 }, at(6))).toBe("happy");
  });

  it("counts stage progress and signed deltas", () => {
    expect(stageSpan({ growth: 123, stageFrom: 100, nextStageAt: 200 })).toEqual({ done: 23, total: 100 });
    expect(stageSpan({ growth: 1300, stageFrom: 1200, nextStageAt: null })).toBeNull();
    expect(stageProgress({ growth: 120, stageFrom: 60, nextStageAt: 180 })).toBe(50);
    expect(stageProgress({ growth: 1300, stageFrom: 1200, nextStageAt: null })).toBe(100);
    expect([signed(1, " nấc"), signed(-10, "°"), signed(18, " EXP")]).toEqual(["+1 nấc", "−10°", "+18 EXP"]);
  });

  it("moves by tier: the rarer the PET, the richer the reaction", () => {
    expect(PET_SPECIES.map((s) => s.tier).join("")).toBe("CCCCBBBBAAAASSSSSS");
    expect((["correct", "wrong", "fast", "slow", "combo"] as const).map((e) => eventMotion("cu", e))).toEqual(["nod", "sad", "nod", "yawn", "happy"]);
    expect((["correct", "wrong", "fast", "slow", "combo"] as const).map((e) => eventMotion("soi", e))).toEqual(["happy", "shake", "fast", "yawn", "happy"]);
    expect((["correct", "wrong", "fast", "slow", "combo"] as const).map((e) => eventMotion("ronglua", e))).toEqual(["happy", "shake", "fast", "yawn", "combo"]);
    expect((["correct", "wrong", "fast", "slow", "combo"] as const).map((e) => eventMotion("kylan", e))).toEqual(["happy", "sad", "fast", "remind", "combo"]);
    // A retired or unknown species reacts like a common one.
    expect(eventMotion("pig", "combo")).toBe("happy");
    expect((["happy", "hungry", "sleepy", "sad", "asleep"] as const).map(moodMotion)).toEqual(["idle", "idle", "sleep", "sad", "sleep"]);
  });

  it("has art for the egg and for every species, stage and motion", () => {
    const motions = ["idle", "nod", "happy", "sad", "shake", "fast", "yawn", "remind", "combo", "eat", "sleep"];
    // Every element and rarity that has a species (PetEngine.ELEMENTS on the backend).
    const eggs = ["gio_C", "dat_C", "lua_C", "gio_B", "dat_B", "lua_B", "nuoc_B", "gio_A", "lua_A", "sam_A", "lua_S", "nuoc_S", "sam_S", "anhsang_S"];
    const files = ["egg/idle.webp", "egg/random/idle.webp", ...eggs.flatMap((e) => [`egg/${e}/idle.webp`, `egg/${e}/hatch.webp`]), ...PET_SPECIES.flatMap((s) => [1, 2, 3, 4, 5, 6].flatMap((stage) => motions.map((m) => `${s.key}/s${stage}/${m}.webp`)))];
    expect(files).toHaveLength(2 + 14 * 2 + 18 * 6 * 11);
    expect(files.filter((f) => !existsSync(`public/pets/${f}`))).toEqual([]);
  });

  it("has wear art for every item, stage and motion, and a scale only for known species", () => {
    const motions = ["idle", "nod", "happy", "sad", "shake", "fast", "yawn", "remind", "combo", "eat", "sleep"];
    const files = SHOP_ITEMS.flatMap((i) => [1, 2, 3, 4, 5, 6].flatMap((s) => motions.map((m) => `wear/${i.key}/s${s}/${m}.webp`)));
    expect(files.filter((file) => !existsSync(`public/pets/${file}`))).toEqual([]);
    expect(Object.keys(WEAR_SCALE).filter((k) => !PET_SPECIES.some((s) => s.key === k) || WEAR_SCALE[k].length !== 6)).toEqual([]);
  });

  it("wears one item per slot and takes a worn one off", () => {
    expect(toggleWorn(["len", "scarf"], "witch")).toEqual(["scarf", "witch"]);
    expect(toggleWorn(["len", "scarf"], "scarf")).toEqual(["len"]);
    expect(toggleWorn([], "cape")).toEqual(["cape"]);
  });

  it("ranks shop items by price", () => {
    expect(itemRarity({ coins: 0, gems: 2 })).toBe("legend");
    expect(itemRarity({ coins: 180, gems: 0 })).toBe("epic");
    expect(itemRarity({ coins: 120, gems: 0 })).toBe("rare");
    expect(itemRarity({ coins: 80, gems: 0 })).toBe("common");
  });

  it("lays out the last 7 local days ending today", () => {
    const week = streakWeek(["2026-12-01", "2026-12-03"], at(8));
    expect(week.map((d) => d.label)).toEqual(["T6", "T7", "CN", "T2", "T3", "T4", "T5"]);
    expect(week.filter((d) => d.done).map((d) => d.day)).toEqual(["2026-12-01", "2026-12-03"]);
    expect(week[6].today).toBe(true);
  });
});

describe("quiz pet reactions", () => {
  const step = (t: ReturnType<typeof newTrack>, questionId: string, correct: boolean | null, now = 0) =>
    nextReaction(t, { questionId, result: correct === null ? null : { questionId, correct }, remainingSeconds: null, hungry: false, now })?.kind ?? null;

  it("cheers runs, calms wrong streaks and speaks once per question", () => {
    const t = newTrack();
    expect([step(t, "a", null, 0), step(t, "a", true, 40_000), step(t, "a", true, 41_000)]).toEqual([null, 1, null]);
    expect(step(t, "b", true, 50_000)).toBe(5);
    expect(step(t, "c", true, 60_000)).toBe(2);
    expect([step(t, "d", false), step(t, "e", false), step(t, "f", false)]).toEqual([3, 3, 4]);
  });

  it("never moves on right or wrong in a test: its three lines are slow, idle, slow", () => {
    expect([6, 7, 8].map((k) => REACTION_EVENT[k as 6 | 7 | 8])).toEqual(["slow", null, "slow"]);
  });

  it("gives test-mode hints: slow, hungry, two minutes left", () => {
    const t = newTrack();
    expect(step(t, "a", null, 0)).toBeNull();
    expect(step(t, "a", null, 121_000)).toBe(6);
    expect(nextReaction(t, { questionId: "b", result: null, remainingSeconds: 300, hungry: true, now: 130_000 })?.kind).toBe(7);
    expect(nextReaction(t, { questionId: "c", result: null, remainingSeconds: 120, hungry: true, now: 131_000 })?.kind).toBe(8);
  });
});
