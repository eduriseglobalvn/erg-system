import { describe, expect, it } from "vitest";

import type { HackView, PlayerState, ServerMessage } from "@/features/games/game-types";
import { applyServerMessage, initialRoomViewState, remainingMs, selectHackScreen, selectHostScreen, type RoomViewState } from "@/features/games/room-state";

const me: PlayerState = { playerId: "p1", displayName: "Minh Anh", stars: 100, coins: 0, streak: 1, rank: 1, playerCount: 2, answeredCount: 1, correctCount: 1 };
const question = { id: "q1", kind: "single_choice", title: "?", points: 1, feedback: { correct: "", incorrect: "", partial: "" }, choices: [] } as never;

function run(messages: ServerMessage[], start: RoomViewState = initialRoomViewState) {
  return messages.reduce((state, message) => applyServerMessage(state, message, 1_000), start);
}

describe("room state machine", () => {
  it("walks lobby -> countdown -> question -> terminal -> attack -> next question", () => {
    const hack: HackView = { code: "m01", servers: 0, layer: 2, layers: ["SCAN", "FIREWALL", "VAULT"], command: null, targets: [], incoming: null, immuneUntil: 0 };
    let state = run([{ type: "room.state", seq: 1, data: { phase: "LOBBY", serverNow: 1_000, screen: "LOBBY", me } }]);
    expect(selectHackScreen(state)).toBe("LOBBY");
    state = run([{ type: "room.countdown", seq: 2, data: { startsAt: 4_000, serverNow: 1_000 } }], state);
    expect(selectHackScreen(state)).toBe("COUNTDOWN");
    state = run([{ type: "room.state", seq: 3, data: { phase: "RUNNING", serverNow: 1_000, screen: "QUESTION", me, question: { index: 0, total: 20, question } } }], { ...state, connection: "open" });
    expect(selectHackScreen(state)).toBe("QUESTION");
    // A wrong answer shows its result until the student moves on.
    state = run([{ type: "answer.result", seq: 4, data: { questionId: "q1", correct: false, me: { ...me, hack }, requeueAfter: 3 } }], state);
    expect(selectHackScreen(state)).toBe("QUESTION");
    expect(state).toMatchObject({ screen: "EXPLAIN", marks: { 0: "wrong" } });
    state = run([{ type: "question", seq: 5, data: { index: 1, total: 20, question } }], state);
    expect(state.answerResult).toBeNull();
    // A right answer unlocks the command of the layer: the terminal is up until it is typed.
    state = run([{ type: "answer.result", seq: 6, data: { questionId: "q1", correct: true, me: { ...me, hack: { ...hack, command: "tai 19" } } } }], state);
    expect(selectHackScreen(state)).toBe("TERMINAL");
    state = run([{ type: "hack.event", seq: 7, data: { event: { kind: "TYPO" }, me: { ...me, hack: { ...hack, command: "tai 19" } } } }], state);
    expect(selectHackScreen(state)).toBe("TERMINAL");
    // The vault is broken and an attack is offered: the terminal stays for the target.
    const targets = [{ code: "m02", displayName: "Bình", coins: 400 }];
    state = run([{ type: "hack.event", seq: 8, data: { event: { kind: "VAULT", layer: 2, gain: 100, pack: "MEDIUM" }, me: { ...me, coins: 100, hack: { ...hack, layer: 0, servers: 1, targets } } } }], state);
    expect(state).toMatchObject({ screen: "HACK_TARGET", me: { coins: 100 } });
    expect(selectHackScreen(state)).toBe("TERMINAL");
    // The attack is on its way and the next question comes at once.
    state = run([{ type: "hack.event", seq: 9, data: { event: { kind: "SENT", code: "m02", name: "Bình" }, me: { ...me, coins: 100, hack: { ...hack, layer: 0, servers: 1 } } } }, { type: "question", seq: 10, data: { index: 2, total: 20, question } }], state);
    expect(selectHackScreen(state)).toBe("QUESTION");
    // Its outcome, and an attack on this player, arrive over the question without moving the screen.
    const incoming = { code: "m03", name: "Chi", block: "chan 4821", endsAt: 20_000 };
    state = run([{ type: "hack.event", seq: 11, data: { event: { kind: "STOLE", code: "m02", name: "Bình", amount: 80 }, me: { ...me, coins: 180, hack } } }, { type: "hack.event", seq: 12, data: { event: { kind: "ALERT", code: "m03", name: "Chi" }, me: { ...me, coins: 180, hack: { ...hack, incoming } } } }], state);
    expect(selectHackScreen(state)).toBe("QUESTION");
    expect(state).toMatchObject({ me: { coins: 180, hack: { incoming: { block: "chan 4821" } } } });
    expect(state.hackEvents.map(({ kind, seq }) => `${seq}:${kind}`)).toEqual(["7:TYPO", "8:VAULT", "9:SENT", "11:STOLE", "12:ALERT"]);
  });

  it("host of the hacking game: keeps the machines of the map and the latest attacks", () => {
    const machine = { playerId: "p1", code: "m01", displayName: "An", coins: 120, servers: 1, layer: 2, online: true, alarm: false, team: 0 };
    const state = run([
      { type: "leaderboard", seq: 1, data: { top: [], hack: [machine] } },
      { type: "hack.attack", seq: 2, data: { from: "p1", to: "p2", state: "SENT" } },
      { type: "hack.attack", seq: 3, data: { from: "p1", to: "p2", state: "STOLE", amount: 40 } },
    ]);
    expect(state.leaderboard?.hack).toEqual([machine]);
    expect(state.hackAttacks).toEqual([{ from: "p1", to: "p2", state: "SENT", seq: 2 }, { from: "p1", to: "p2", state: "STOLE", amount: 40, seq: 3 }]);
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

  it("applies a socket error without seq and keeps lastSeq", () => {
    const state = run([
      { type: "room.state", seq: 9, data: { phase: "LOBBY", serverNow: 1_000, screen: "LOBBY", me } },
      { type: "error", data: { code: "FORBIDDEN", message: "no" } },
    ]);
    expect(state.error?.code).toBe("FORBIDDEN");
    expect(state.lastSeq).toBe(9);
  });
});
