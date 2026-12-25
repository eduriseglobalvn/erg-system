import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { EGG_ODDS, eventMotion, itemRarity, moodMotion, PET_SPECIES, petMood, signed, stageProgress, stageSpan, streakWeek, stageUnlock, toggleWorn, warmthText } from "@/features/elearning/student-pet/pet-model";
import { chatAct, givenName, idleAct, talkLines, tapAct } from "@/features/elearning/student-pet/pet-talk";
import { petMeshShown } from "@/features/elearning/student-pet/pet-stage-3d";
import { newTrack, nextReaction, REACTION_EVENT } from "@/features/elearning/student-pet/quiz-pet-reactions";

const at = (h: number, m = 0) => new Date(2026, 11, 3, h, m);

describe("pet model", () => {
  it("shows an egg's warmth as correct answers", () => {
    expect(warmthText({ warmth: 12, hatchWarmth: 30 })).toBe("12/30 câu đúng");
    expect(Object.values(EGG_ODDS).reduce((sum, odds) => sum + odds, 0)).toBe(100);
  });

  it("talks by mood and calls the student by their given name", () => {
    expect([givenName("Trần Thị Mai Anh"), givenName("  An "), givenName(null)]).toEqual(["Anh", "An", ""]);
    const base = { name: "Bông", student: "An", dueToday: false, streak: 0, expToNext: null, seeds: 0, hour: 9 };
    const hungry = talkLines({ ...base, mood: "hungry" });
    expect(hungry.map((l) => l.clip)).toEqual(["beg", "hungry", "beg", "hungry", "point"]);
    expect(hungry[0].text).toBe("An ơi, mình đói rồi, cho mình 1 hạt nhé.");
    expect(talkLines({ ...base, mood: "hungry", seeds: 2 })[4].text).toBe("An ơi, bạn còn 2 hạt kìa, cho mình ăn với!");
    expect(talkLines({ ...base, mood: "asleep" })).toHaveLength(1);
    const happy = talkLines({ ...base, student: "", mood: "happy", dueToday: true, streak: 3, expToNext: 20 }).map((l) => l.text);
    expect(happy).toEqual(expect.arrayContaining(["Bạn ơi, chào buổi sáng!", "Bạn ơi, hôm nay có bài đến hạn, mình làm cùng nhé!", "Chuỗi 3 ngày rồi đó bạn, giữ tiếp nhé!", "Đọc kỹ đề rồi hãy chọn, đừng vội."]));
    // A happy PET sometimes only plays; an unhappy one always speaks; "Nói tiếp" never repeats the last line.
    expect(idleAct({ ...base, mood: "happy" }, () => 0.99).text).toBeUndefined();
    expect(idleAct({ ...base, mood: "sad" }, () => 0.99).text).toBe("An ơi, mình làm bài tiếp theo cùng nhau nhé!");
    expect(tapAct({ ...base, mood: "happy" }, () => 0).text).toBe("Ơ, An gọi mình à?");
    expect(chatAct({ ...base, mood: "asleep" }, undefined).clip).toBe("sleep");
    expect(chatAct({ ...base, mood: "sad" }, "An ơi, mình buồn vì có bài bị bỏ…", () => 0).clip).toBe("comfort");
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
    expect((["happy", "hungry", "sleepy", "sad", "asleep"] as const).map(moodMotion)).toEqual(["idle", "hungry", "sleep", "sad", "sleep"]);
  });

  it("has art for every egg, and a 3D model with a still image for every species", () => {
    // Every element and rarity that has a species (PetEngine.ELEMENTS on the backend).
    const eggs = ["gio_C", "dat_C", "lua_C", "gio_B", "dat_B", "lua_B", "nuoc_B", "gio_A", "lua_A", "sam_A", "lua_S", "nuoc_S", "sam_S", "anhsang_S"];
    const files = ["pets/egg/idle.webp", "pets/egg/random/idle.webp", ...eggs.flatMap((e) => [`pets/egg/${e}/idle.webp`, `pets/egg/${e}/hatch.webp`]), ...PET_SPECIES.flatMap((s) => [`pets3d/${s.key}.glb`, `pets3d/${s.key}.webp`])];
    expect(files).toHaveLength(2 + 14 * 2 + 18 * 2);
    expect(files.filter((f) => !existsSync(`public/${f}`))).toEqual([]);
  });

  it("shows only the worn items, and a legendary's effects by level", () => {
    const shown = (material: string, level: number, worn: string[] = []) => petMeshShown(material, { worn, level });
    expect([shown("pet", 1), shown("wear_scarf_blue.001", 1), shown("wear_scarf_blue.001", 1, ["scarf"]), shown("wear_glass_dark", 6, ["scarf"])]).toEqual([true, false, true, false]);
    expect([1, 4, 5, 6].map((level) => [shown("fx_ground", level), shown("fx_halo", level), shown("fx_burst", level)])).toEqual([[true, false, false], [true, false, false], [true, true, false], [true, true, true]]);
    expect(stageUnlock(2, "cu")).toBe("+5% XP · Tự đi dạo quanh màn hình");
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
