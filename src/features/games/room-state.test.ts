import { describe, expect, it } from "vitest";

import type { PlayerState, ServerMessage } from "@/features/games/game-types";
import { applyServerMessage, initialRoomViewState, remainingMs, selectHackScreen, selectHostScreen, type RoomViewState } from "@/features/games/room-state";

const me: PlayerState = { playerId: "p1", displayName: "Minh Anh", stars: 100, coins: 0, streak: 1, rank: 1, playerCount: 2, answeredCount: 1, correctCount: 1 };
const question = { id: "q1", kind: "single_choice", title: "?", points: 1, feedback: { correct: "", incorrect: "", partial: "" }, choices: [] } as never;

function run(messages: ServerMessage[], start: RoomViewState = initialRoomViewState) {
  return messages.reduce((state, message) => applyServerMessage(state, message, 1_000), start);
}

describe("room state machine", () => {
  it("keeps the minefield and the other runners as the server last told them", () => {
    const field = { level: 1, cols: 2, rows: 2, cells: [-1, -1, 0, 1], at: 3, campEvery: 4, scans: 0, used: 0, blasts: 0, blast: -1, done: false, place: 0, gained: 0, score: 0 };
    const state = run([
      { type: "dig", seq: 1, data: field },
      { type: "dig.crowd", seq: 2, data: { crowd: [{ playerId: "s1", displayName: "An", level: 1, at: 2 }] } },
      { type: "dig", seq: 3, data: { ...field, cells: [-1, 1, 0, 1], at: 1, done: true, place: 1, gained: 180, score: 185 } },
    ]);
    expect(state.dig).toMatchObject({ at: 1, done: true, score: 185 });
    expect(state.digCrowd).toEqual([{ playerId: "s1", displayName: "An", level: 1, at: 2 }]);
  });

  it("walks lobby -> countdown -> question -> boxes -> hack -> next question", () => {
    let state = run([{ type: "room.state", seq: 1, data: { phase: "LOBBY", serverNow: 1_000, screen: "LOBBY", me, passwords: ["Robot"] } }]);
    expect(selectHackScreen(state)).toBe("LOBBY");
    expect(state.passwords).toEqual(["Robot"]);
    state = run([{ type: "room.countdown", seq: 2, data: { startsAt: 4_000, serverNow: 1_000 } }], state);
    expect(selectHackScreen(state)).toBe("COUNTDOWN");
    state = run([{ type: "room.state", seq: 3, data: { phase: "RUNNING", serverNow: 1_000, screen: "QUESTION", me, question: { index: 0, total: 20, question } } }], { ...state, connection: "open" });
    expect(selectHackScreen(state)).toBe("QUESTION");
    // A wrong answer shows its result until the student moves on.
    state = run([{ type: "answer.result", seq: 4, data: { questionId: "q1", correct: false, me, requeueAfter: 3 } }], state);
    expect(selectHackScreen(state)).toBe("QUESTION");
    expect(state).toMatchObject({ screen: "EXPLAIN", marks: { 0: "wrong" } });
    state = run([{ type: "question", seq: 5, data: { index: 1, total: 20, question } }], state);
    expect(state.answerResult).toBeNull();
    // A right answer goes on to the boxes.
    state = run([{ type: "answer.result", seq: 6, data: { questionId: "q1", correct: true, me } }, { type: "loot.offer", seq: 7, data: { slots: 3 } }], state);
    expect(selectHackScreen(state)).toBe("LOOT");
    const slots = [{ kind: "HACK_COMMAND" as const, coins: 0 }, { kind: "EMPTY" as const, coins: 0 }, { kind: "SCRAP" as const, coins: 50 }];
    state = run([{ type: "loot.result", seq: 8, data: { pickedSlot: 0, slots, me, hackGuess: { targetId: "p2", targetName: "Bình", coins: 400, options: ["Robot", "Cá Heo", "La Bàn"] } } }], state);
    expect(selectHackScreen(state)).toBe("HACK_GUESS");
    state = run([{ type: "hack.result", seq: 10, data: { correct: true, amount: 100, targetId: "p2", targetName: "Bình", me: { ...me, coins: 100 } } }], state);
    expect(selectHackScreen(state)).toBe("LOOT_RESULT");
    expect(state).toMatchObject({ me: { coins: 100 }, hackResult: { amount: 100 } });
    // A box without a hack command shows what it held; the victim of a hack is told who took what.
    state = run([{ type: "loot.result", seq: 11, data: { pickedSlot: 2, slots, me } }, { type: "hacked", seq: 12, data: { by: "Bình", amount: 25, me: { ...me, coins: 75 } } }], state);
    expect(selectHackScreen(state)).toBe("LOOT_RESULT");
    expect(state).toMatchObject({ hackResult: null, hacked: { by: "Bình", amount: 25 }, me: { coins: 75 } });
    state = run([{ type: "question", seq: 13, data: { index: 2, total: 20, question } }], state);
    expect(state.lootResult).toBeNull();
    // With several victims the player first chooses whom to hack.
    const hackTargets = [{ playerId: "p2", displayName: "Bình", coins: 400 }, { playerId: "p3", displayName: "Chi", coins: 300 }];
    state = run([{ type: "loot.result", seq: 14, data: { pickedSlot: 0, slots, me, hackTargets } }], state);
    expect(selectHackScreen(state)).toBe("HACK_TARGET");
    state = run([{ type: "hack.aimed", seq: 15, data: { targetId: "p3", targetName: "Chi", coins: 300, options: ["Robot", "Cá Heo", "La Bàn"] } }], state);
    expect(selectHackScreen(state)).toBe("HACK_GUESS");
    expect(state).toMatchObject({ hackTargets: null, hackGuess: { targetName: "Chi" } });
  });

  it("tells a player who guessed wrong at their vault, without touching the screen", () => {
    const before = { ...initialRoomViewState, screen: "QUESTION" as const, lastSeq: 4 };
    const after = applyServerMessage(before, { type: "hack.warned", seq: 5, data: { by: "Chi" } }, 0);
    expect(after).toMatchObject({ screen: "QUESTION", hacked: { by: "Chi", amount: 0, seq: 5 } });
  });

  it("shows the right answer only when the server sends the key", () => {
    const choices = [{ id: "a", label: "A" }, { id: "b", label: "B" }];
    const asked = run([{ type: "question", seq: 1, data: { index: 0, total: 3, question: { ...(question as object), choices } as never } }]);
    const wrong = { questionId: "q1", correct: false, me };
    const shown = run([{ type: "answer.result", seq: 2, data: { ...wrong, correctAnswer: { correctChoiceId: "b" } } }], asked);
    expect(shown.question?.question.choices?.find(({ correct }) => correct)?.id).toBe("b");
    const hidden = run([{ type: "answer.result", seq: 2, data: { ...wrong, correctAnswer: null } }], asked);
    expect(hidden.question?.question.choices?.some(({ correct }) => correct)).toBe(false);
  });

  it("keeps the round of a question and closes the question with the round", () => {
    const open = { no: 1, kind: "START", total: 3, marks: [], open: true };
    const asked = run([{ type: "question", seq: 1, data: { index: 0, total: 3, question, round: open } }]);
    expect(asked.round).toEqual(open);
    const closed = run([{ type: "round", seq: 2, data: { ...open, marks: [true, true, false], open: false } }], asked);
    expect(closed).toMatchObject({ screen: "PLAYING", question: null, round: { open: false } });
  });

  it("ignores replayed seq numbers after a resume but always accepts a full room.state", () => {
    const state = run([{ type: "room.lobby", seq: 5, data: { players: [], count: 3, classSize: 32, missing: [] } }]);
    const replay = applyServerMessage(state, { type: "room.lobby", seq: 4, data: { players: [], count: 1, classSize: 32, missing: [] } }, 0);
    expect(replay.lobby?.count).toBe(3);
    const snapshot = applyServerMessage(state, { type: "room.state", seq: 2, data: { phase: "LOBBY", serverNow: 0, screen: "LOBBY", lobby: { players: [], count: 9, classSize: 32, missing: [] } } }, 0);
    expect(snapshot.lobby?.count).toBe(9);
    expect(snapshot.lastSeq).toBe(5);
  });

  it("shows reconnect over any screen except a finished game, and time-up then result at the end", () => {
    const running = run([{ type: "room.state", seq: 1, data: { phase: "RUNNING", serverNow: 0, screen: "QUESTION", me, question: { index: 0, total: 1, question } } }]);
    expect(selectHackScreen({ ...running, connection: "reconnecting" })).toBe("RECONNECT");
    expect(selectHackScreen({ ...running, connection: "failed" })).toBe("RECONNECT");
    const ending = run([{ type: "room.phase", seq: 2, data: { phase: "ENDING" } }], running);
    expect(selectHackScreen(ending)).toBe("TIME_UP");
    const ended = run([{ type: "room.ended", seq: 3, data: { final: [] } }], ending);
    expect(selectHackScreen({ ...ended, connection: "reconnecting" })).toBe("RESULT");
  });

  it("derives the clock from serverNow and freezes it while paused", () => {
    const state = run([{ type: "room.state", seq: 1, data: { phase: "RUNNING", serverNow: 5_000, endsAt: 65_000, screen: "QUESTION" } }]);
    // local now was 1 000 when the snapshot arrived: offset +4 000.
    expect(remainingMs(state, 1_000)).toBe(60_000);
    expect(remainingMs(state, 31_000)).toBe(30_000);
    const paused = run([{ type: "room.phase", seq: 2, data: { phase: "PAUSED", pausedRemainingMs: 42_000 } }], state);
    expect(remainingMs(paused, 99_000)).toBe(42_000);
  });

  it("host: me stays null, phases pick the teacher view and class.stats is kept", () => {
    let state = run([{ type: "room.state", seq: 1, data: { phase: "LOBBY", serverNow: 1_000, screen: "LOBBY", me: null, lobby: { players: [], count: 0, classSize: 32, missing: [] } } }]);
    expect(state.me).toBeNull();
    expect(selectHostScreen(state)).toBe("LOBBY");
    expect(selectHostScreen(initialRoomViewState)).toBe("LOADING");
    state = run([{ type: "room.phase", seq: 2, data: { phase: "RUNNING", endsAt: 61_000 } }], state);
    expect(selectHostScreen(state)).toBe("LIVE");
    const stats = { answeredTotal: 5, accuracy: 0.74, perQuestion: [{ questionId: "q1", title: "Q", wrongRate: 0.5, wrongPlayers: 1, answeredPlayers: 2 }], playersOnline: 3, playerCount: 4, avgProgress: 1.5, questionTotal: 10, hackWins: 0 };
    state = run([{ type: "class.stats", seq: 3, data: stats }], state);
    expect(state.stats).toEqual(stats);
    expect(state.me).toBeNull();
    state = run([{ type: "room.phase", seq: 4, data: { phase: "PAUSED", pausedRemainingMs: 30_000 } }], state);
    expect(selectHostScreen(state)).toBe("LIVE");
    expect(remainingMs(state, 5_000)).toBe(30_000);
    state = run([{ type: "room.ended", seq: 5, data: { final: [] } }], state);
    expect(selectHostScreen(state)).toBe("ENDED");
    expect(selectHostScreen({ ...state, phase: "CANCELLED" })).toBe("CANCELLED");
  });

  it("keeps the newest view of a sea battle and takes the server's word after a reconnect", () => {
    const sea = { table: 1, turn: 2, phase: "FIRE", shells: 2 } as never;
    let state = run([{ type: "sea", seq: 3, data: sea }]);
    expect(state.sea).toBe(sea);
    state = run([{ type: "sea", seq: 2, data: {} as never }], state);
    expect(state.sea).toBe(sea);
    state = run([{ type: "room.state", seq: 4, data: { phase: "RUNNING", serverNow: 1_000, screen: "PLAYING", me } }], state);
    expect(state.sea).toBeNull();
  });

  it("applies a socket error without seq and keeps lastSeq", () => {
    const state = run([
      { type: "room.state", seq: 9, data: { phase: "LOBBY", serverNow: 1_000, screen: "LOBBY", me } },
      { type: "error", data: { code: "FORBIDDEN", message: "no" } },
    ]);
    expect(state.error?.code).toBe("FORBIDDEN");
    expect(state.lastSeq).toBe(9);
  });
});
