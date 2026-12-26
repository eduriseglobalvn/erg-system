import { describe, expect, it } from "vitest";

import type { RoomSummary } from "@/features/games/game-types";
import { readPopRoom } from "@/features/games/pop/teacher/read-pop-room";
import { initialRoomViewState } from "@/features/games/room-state";
import { GAME_TYPES, GAMES } from "@/features/games/teacher/game-catalog";
import { groupWord, modeName } from "@/features/games/teacher/host/host-room";

describe("the teacher's view of Đại Chiến Bóng Nước", () => {
  it("is always played at tables and counted in points", () => {
    const room = readPopRoom({ ...initialRoomViewState, phase: "RUNNING", settings: { mode: "TEAM", groupSize: 5, minutes: 10, options: {} }, players: [{ playerId: "a", displayName: "An", team: 2, value: 30, score: 120, lives: 1, activity: "", online: true, correctCount: 3, answeredCount: 4, wrong: [] }] }, { code: "1234" } as RoomSummary);
    expect(room.mode).toBe("TEAM");
    expect(room.teamSize).toBe(5);
    expect(groupWord(room)).toBe("Bàn");
    expect(modeName(room)).toBe("Theo bàn");
    expect(room.copy?.unit).toBe("điểm");
    expect(room.climbers[0]).toMatchObject({ name: "An", group: 2, best: 120, height: 30 });
  });

  it("is a game a teacher can pick", () => {
    expect(GAME_TYPES).toContain("POP");
    expect(GAMES.POP.name).toBe("Đại Chiến Bóng Nước");
  });
});
