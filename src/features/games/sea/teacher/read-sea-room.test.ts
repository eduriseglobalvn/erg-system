import { describe, expect, it } from "vitest";

import { initialRoomViewState } from "@/features/games/room-state";
import { readSeaRoom } from "@/features/games/sea/teacher/read-sea-room";

describe("readSeaRoom", () => {
  it("shows the room in pairs and counts points and ships", () => {
    const state = {
      ...initialRoomViewState,
      phase: "RUNNING" as const,
      settings: { mode: "BATTLE", groupSize: 2, minutes: 10, options: {} },
      players: [{ playerId: "a", displayName: "An", team: 1, value: 130, score: 130, lives: 3, activity: "", online: true, correctCount: 2, answeredCount: 3, wrong: [] }],
    };
    const room = readSeaRoom(state, undefined);
    expect(room.mode).toBe("ROPE");
    expect(room.minutes).toBe(10);
    expect(room.copy?.unit).toBe("điểm");
    expect(room.climbers[0]).toMatchObject({ name: "An", group: 1, best: 130, hearts: 3 });
    const bigger = readSeaRoom({ ...state, settings: { ...state.settings, groupSize: 5 } }, undefined);
    expect(bigger).toMatchObject({ mode: "TEAM", teamSize: 5 });
  });
});
