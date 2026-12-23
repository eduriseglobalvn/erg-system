import { describe, expect, it } from "vitest";

import type { PlayerProgress } from "@/features/games/game-types";
import { initialRoomViewState } from "@/features/games/room-state";
import { groupWord, modeName, statusName } from "@/features/games/teacher/host/host-room";
import { chartTop, readTownRoom } from "@/features/games/town/teacher/read-town-room";

const player = (id: string, value: number): PlayerProgress => ({ playerId: id, displayName: id, team: 1, value, score: value, lives: 2, activity: "playing", online: true, correctCount: 3, answeredCount: 4, wrong: [] });

describe("readTownRoom", () => {
  it("shows the money and the plots of every player, in the words of the game", () => {
    const room = readTownRoom({ ...initialRoomViewState, phase: "RUNNING", settings: { mode: "TEAM", groupSize: 4, minutes: 10, options: {} }, players: [player("An", 720), player("Bình", 480)] }, undefined);
    expect(room.climbers.map(({ name, height, hearts }) => [name, height, hearts])).toEqual([["An", 720, 2], ["Bình", 480, 2]]);
    expect(room.mode).toBe("TEAM");
    expect(groupWord(room)).toBe("Bàn");
    expect(modeName(room)).toBe("Chơi theo bàn");
    expect(statusName(room.climbers[0].status, room.copy)).toBe("Đang chơi");
    expect(room.copy?.unit).toBe("xu");
  });

  it("plays alone when the room has a mode this game does not know", () => {
    const room = readTownRoom({ ...initialRoomViewState, phase: "LOBBY", settings: { mode: "ROPE", groupSize: 2, minutes: 10, options: {} } }, undefined);
    expect(room.mode).toBe("SOLO");
    expect(groupWord(room)).toBe("");
  });

  it("keeps the climbing games' own words when a game hands none", () => {
    expect(groupWord({ mode: "TEAM" })).toBe("Đội");
    expect(statusName("climbing")).toBe("Đang leo");
  });
});

describe("chartTop", () => {
  it("leaves headroom over the richest player", () => {
    expect(chartTop(0)).toBe(1000);
    expect(chartTop(950)).toBe(1500);
    expect(chartTop(2300)).toBe(3000);
  });
});
