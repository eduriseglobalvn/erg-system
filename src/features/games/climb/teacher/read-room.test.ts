import { describe, expect, it } from "vitest";

import { readClimbRoom } from "@/features/games/climb/teacher/read-room";
import type { PlayerProgress, RoomEndedData } from "@/features/games/game-types";
import { initialRoomViewState, type RoomViewState } from "@/features/games/room-state";

const player = { playerId: "a", displayName: "An", team: 1, value: 12, score: 30, stage: 0, lives: 2, activity: "hanging", online: true, correctCount: 3, answeredCount: 5, wrong: ["q1"] } as PlayerProgress;
const state: RoomViewState = {
  ...initialRoomViewState,
  phase: "RUNNING",
  players: [player, { ...player, playerId: "b", displayName: "Bình", online: false }],
  stats: { perQuestion: [{ questionId: "q1", title: "Câu 1", wrongPlayers: 2 }, { questionId: "q2", title: "Câu 2", wrongPlayers: 0 }] } as RoomViewState["stats"],
};

describe("the room on the teacher's screen", () => {
  it("shows where everybody is, what they do and what went wrong", () => {
    const room = readClimbRoom(state, undefined);
    expect(room.climbers.map(({ name, height, best, status, wrong }) => ({ name, height, best, status, wrong }))).toEqual([
      { name: "An", height: 12, best: 30, status: "hanging", wrong: ["Câu 1"] },
      { name: "Bình", height: 12, best: 30, status: "offline", wrong: ["Câu 1"] },
    ]);
    expect(room.worst).toEqual([{ id: "q1", title: "Câu 1", players: 2 }]);
  });

  it("takes the final result over the last look at the players", () => {
    const ended = { final: [{ playerId: "a", score: 44, correctCount: 4, answeredCount: 6 }] } as RoomEndedData;
    expect(readClimbRoom({ ...state, phase: "ENDED", ended }, undefined).climbers[0]).toMatchObject({ best: 44, correct: 4, answered: 6 });
  });

  it("offers levels only when the server knows them", () => {
    const settings = { mode: "SOLO", groupSize: 0, minutes: 10, options: { map: "snow" } };
    expect(readClimbRoom({ ...state, settings }, undefined).level).toBeNull();
    expect(readClimbRoom({ ...state, settings: { ...settings, options: { map: "snow", level: "hard" } } }, undefined).level).toBe("hard");
  });
});
