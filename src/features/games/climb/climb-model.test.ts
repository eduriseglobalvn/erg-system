import { describe, expect, it } from "vitest";

import { cameraShift, classProgress, firstTryCount, gradeAnswer, initialClimbState, nextQuestion, placeOf, startClimb, TRAIL, trailPoint } from "@/features/games/climb/climb-model";

const ids = ["a", "b", "c", "d", "e"];
const started = () => startClimb(initialClimbState(ids), "meo");

describe("climb model", () => {
  it("climbs one step per correct answer and drops the question", () => {
    const graded = gradeAnswer(started(), true);
    expect(graded).toMatchObject({ altitude: 1, streak: 1, graded: { correct: true } });
    expect(nextQuestion(graded).queue).toEqual(["b", "c", "d", "e"]);
  });

  it("keeps the altitude on a wrong answer and brings the question back after three others", () => {
    const graded = gradeAnswer(gradeAnswer(started(), true), false);
    expect(graded.altitude).toBe(1);
    const missed = nextQuestion(gradeAnswer(nextQuestion(gradeAnswer(started(), true)), false));
    expect(missed).toMatchObject({ altitude: 1, streak: 0, wrong: { b: 1 } });
    expect(missed.queue).toEqual(["c", "d", "e", "b"]);
  });

  it("ignores a second grade until the next question", () => {
    const once = gradeAnswer(started(), false);
    expect(gradeAnswer(once, true)).toBe(once);
  });

  it("reaches the summit only when every question is mastered", () => {
    let state = nextQuestion(gradeAnswer(started(), false));
    while (state.phase === "CLIMB") state = nextQuestion(gradeAnswer(state, true));
    expect(state).toMatchObject({ phase: "SUMMIT", altitude: 5, answered: 6, bestStreak: 5 });
    expect(firstTryCount(state)).toBe(4);
  });

  it("measures the class and the place", () => {
    expect(classProgress([5, 0, 10], 10)).toBe(0.5);
    expect(classProgress([], 10)).toBe(0);
    expect(placeOf(3, [5, 3, 1])).toBe(2);
  });

  it("walks the trail from base camp to the summit", () => {
    expect(trailPoint(0)).toEqual({ x: TRAIL[0][0], y: TRAIL[0][1] });
    const top = trailPoint(1);
    expect(top.x).toBeCloseTo(TRAIL[TRAIL.length - 1][0]);
    expect(top.y).toBeCloseTo(TRAIL[TRAIL.length - 1][1]);
    expect(trailPoint(0.5).y).toBeLessThan(trailPoint(0.25).y);
  });

  it("keeps the phone camera inside the scene", () => {
    expect(cameraShift(560, 250)).toBe(-350);
    expect(cameraShift(95, 250)).toBe(-0);
  });
});
