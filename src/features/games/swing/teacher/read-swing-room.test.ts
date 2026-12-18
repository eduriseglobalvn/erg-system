import { describe, expect, it } from "vitest";

import { initialRoomViewState, type RoomViewState } from "@/features/games/room-state";
import { rankClimbers, rankGroups, type RoomClimber } from "@/features/games/teacher/host/host-room";
import { cliffScale, readSwingRoom } from "@/features/games/swing/teacher/read-swing-room";

const climber = (id: string, best: number, correct: number, group = 1): RoomClimber => ({ id, name: id, group, height: best, best, hearts: 3, correct, answered: correct, status: "climbing", wrong: [] });

describe("swing teacher ranking", () => {
  it("puts the one with more right answers first when two reached the same height", () => {
    expect(rankClimbers([climber("An", 80, 2), climber("Bình", 80, 3)]).map(({ id }) => id)).toEqual(["Bình", "An"]);
  });

  it("scores a team by its average height", () => {
    const [first] = rankGroups("TEAM", [climber("An", 100, 0, 1), climber("Bình", 20, 0, 1), climber("Chi", 50, 0, 2)]);
    expect(first).toMatchObject({ no: 1, score: 60 });
  });
});

describe("cliffScale", () => {
  it("shows at least 50 m before anyone has climbed", () => {
    expect(cliffScale(0).top).toBe(50);
  });

  it("leaves a tenth of headroom above the leader, rounded up to 25 m", () => {
    expect(cliffScale(230).top).toBe(275);
  });

  it("marks the scale from the foot to the top", () => {
    const { top, ticks } = cliffScale(230);
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)).toBeLessThanOrEqual(top);
    expect(ticks.length).toBeGreaterThan(2);
  });
});

describe("readSwingRoom", () => {
  it("reads the players' heights and the leader's best", () => {
    const state: RoomViewState = {
      ...initialRoomViewState,
      phase: "RUNNING",
      players: [
        { playerId: "a", displayName: "An", team: 0, value: 40, score: 120, lives: 2, activity: "climbing", online: true, correctCount: 5, answeredCount: 6, wrong: [] },
        { playerId: "b", displayName: "Bình", team: 0, value: 10, score: 30, lives: 3, activity: "asked", online: true, correctCount: 1, answeredCount: 1, wrong: [] },
      ],
    } as RoomViewState;
    const room = readSwingRoom(state, undefined);
    expect(room.leaderMeters).toBe(120);
    expect(room.climbers.map(({ height, best }) => [height, best])).toEqual([[40, 120], [10, 30]]);
    expect(room).not.toHaveProperty("map");
  });
});
