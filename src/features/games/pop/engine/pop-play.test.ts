import { describe, expect, it, vi } from "vitest";

import { applyEvent, free, phaseAt, ranked, reachOf, readEvents, readTable, type PopTable } from "@/features/games/pop/engine/pop-model";
import { PopPlay } from "@/features/games/pop/engine/pop-play";
import { PET_SHOTS, SHEET, frameOf } from "@/features/games/pop/engine/pop-sheet";
import { fuse, puffSize } from "@/features/games/pop/engine/pop-view";

const RULES = { introMs: 5000, playMs: 85_000, rainMs: 15_000, fuseMs: 2000, blastMs: 500, trapMs: 20_000, soakMs: 3000, stepMs: [250, 215, 185, 160], seats: [[0, 0], [4, 2]] };
const pawn = (id: string, seat: number, x: number, y: number) => ({ id, name: id, seat, x, y, kernels: 1, reach: 2, speed: 0, trap: 0, down: 0, chest: false, safe: 0, away: false, score: 0, round: 0, catches: 0, look: "" });
/** A 5 by 3 board: a wall in the middle, a crate right of the first player. */
const sent = () => ({ table: 1, round: 0, w: 5, h: 3, cells: ".x..." + "..#.." + ".....", pawns: [pawn("me", 0, 0, 0), pawn("ann", 1, 4, 2)], kernels: [], items: [[3, "STAR"]], best: "ann", rules: RULES });
const table = () => readTable(sent()) as PopTable;
/** A moment of the game clock in the middle of play. */
const PLAY = 30_000;

function playing() {
  const send = vi.fn();
  const play = new PopPlay("me", send);
  play.load(table());
  return { play, send, board: play.table as PopTable };
}

describe("the table as the server sends it", () => {
  it("is read whole, and anything else is not a table", () => {
    const read = table();
    expect(read.cells).toHaveLength(15);
    expect(read.pawns.get("ann")).toMatchObject({ x: 4, y: 2 });
    expect(read.items.get(3)).toBe("STAR");
    expect(read.best).toBe("ann");
    expect(readTable({ ...sent(), cells: "..." })).toBeNull();
    expect(readTable("nonsense")).toBeNull();
    expect(readEvents({ nothing: 1 })).toEqual([]);
  });

  it("splits every round into a look at the new maze and play that ends in rain", () => {
    expect(phaseAt(RULES, 0)).toEqual({ round: 0, intro: true, rain: false, leftMs: 5000 });
    expect(phaseAt(RULES, 5000)).toMatchObject({ intro: false, rain: false, leftMs: 85_000 });
    expect(phaseAt(RULES, 76_000)).toMatchObject({ intro: false, rain: true, leftMs: 14_000 });
    expect(phaseAt(RULES, 90_000 + 4000)).toEqual({ round: 1, intro: true, rain: false, leftMs: 1000 });
  });

  it("knows which squares a balloon will wet: a wall or a chest stops the water, a crate stops it and gets wet", () => {
    const board = table();
    expect(reachOf(board, { id: 1, cell: 5, seat: 0, reach: 2, at: 0 }).sort((a, b) => a - b)).toEqual([0, 5, 6, 10]);
    expect(reachOf(board, { id: 2, cell: 0, seat: 0, reach: 2, at: 0 }).sort((a, b) => a - b)).toEqual([0, 1, 5, 10]);
    applyEvent(board, { k: "c", cell: 10, v: "q" }, "me");
    expect(reachOf(board, { id: 2, cell: 0, seat: 0, reach: 2, at: 0 }).sort((a, b) => a - b)).toEqual([0, 1, 5]);
    expect(free(board, 0, 2)).toBe(false);
  });

  it("lets a player onto floor only: no wall, no crate, no kernel, not off the board", () => {
    const board = table();
    expect(free(board, 0, 1)).toBe(true);
    expect(free(board, 1, 0)).toBe(false);
    expect(free(board, 2, 1)).toBe(false);
    expect(free(board, -1, 0)).toBe(false);
    applyEvent(board, { k: "b", id: 1, cell: 5, seat: 1, reach: 1, at: 2500 }, "me");
    expect(free(board, 0, 1)).toBe(false);
  });

  it("follows what popped: kernels gone, crates broken, things on the floor, then taken", () => {
    const board = table();
    applyEvent(board, { k: "b", id: 1, cell: 0, seat: 0, reach: 1, at: 2500 }, "me");
    applyEvent(board, { k: "x", ids: [1], cells: [0, 1, 5], crates: [1], drops: [[1, "MORE"]] }, "me");
    expect(board.kernels.size).toBe(0);
    expect(board.cells[1]).toBe(".");
    expect(board.items.get(1)).toBe("MORE");
    applyEvent(board, { k: "t", cell: 1, seat: 1 }, "me");
    expect(board.items.has(1)).toBe(false);
  });

  it("ranks a table by score", () => {
    const board = table();
    applyEvent(board, { k: "p", ...pawn("ann", 1, 4, 2), score: 50 }, "me");
    expect(ranked(board).map(({ id }) => id)).toEqual(["ann", "me"]);
  });
});

describe("walking", () => {
  it("steps one square at the player's pace and tells the server each step", () => {
    const { play, send, board } = playing();
    play.step("down", PLAY, 1000);
    expect(send).toHaveBeenLastCalledWith("pop.move", { x: 0, y: 1 });
    // In the middle of a step nothing new starts.
    play.step("down", PLAY, 1100);
    expect(send).toHaveBeenCalledTimes(1);
    expect(play.shows(1125, () => null)[0]).toMatchObject({ x: 0, y: 0.5, facing: 0, walking: true, me: true });
    // The key is still held when the step ends: the next one starts where it ended, so the pace is exact.
    play.step("down", PLAY, 1260);
    expect(send).toHaveBeenLastCalledWith("pop.move", { x: 0, y: 2 });
    expect(play.shows(1375, () => null)[0].y).toBeCloseTo(1.5);
    expect(board.pawns.get("me")).toMatchObject({ x: 0, y: 2 });
  });

  it("turns towards a wall or crate without stepping, and stands still while the maze is shown and while trapped", () => {
    const { play, send, board } = playing();
    play.step("right", PLAY, 1000);
    expect(send).not.toHaveBeenCalled();
    expect(play.shows(1000, () => null)[0]).toMatchObject({ facing: 2, flip: false });
    play.step("down", 1000, 2000);
    play.drop(1000);
    expect(send).not.toHaveBeenCalled();
    play.apply([{ k: "p", ...pawn("me", 0, 0, 0), trap: PLAY + 8000 }], 3000);
    play.step("down", PLAY, 3100);
    play.drop(PLAY);
    expect(send).not.toHaveBeenCalled();
    expect(board.pawns.get("me")?.trap).toBeGreaterThan(0);
  });

  it("opens a golden chest by walking into it, without moving", () => {
    const { play, send, board } = playing();
    play.apply([{ k: "c", cell: 5, v: "q" }], 900);
    play.step("down", PLAY, 1000);
    expect(send).toHaveBeenLastCalledWith("pop.move", { x: 0, y: 1 });
    expect(board.pawns.get("me")).toMatchObject({ x: 0, y: 0 });
    // The key is held: the chest is not asked for every frame.
    play.step("down", PLAY, 1016);
    expect(send).toHaveBeenCalledTimes(1);
    // The server took the bump: the player answers there and does not walk.
    play.apply([{ k: "c", cell: 5, v: "o" }, { k: "p", ...pawn("me", 0, 0, 0), chest: true }], 1100);
    play.step("right", PLAY, 2000);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("keeps its own place when the server reports the player, and takes the server's when a step is refused or the player comes back", () => {
    const { play, board } = playing();
    play.step("down", PLAY, 1000);
    // A report made before the server saw the step still says (0,0).
    play.apply([{ k: "p", ...pawn("me", 0, 0, 0), score: 10 }], 1050);
    expect(board.pawns.get("me")).toMatchObject({ x: 0, y: 1, score: 10 });
    play.fix(0, 0);
    expect(play.shows(1060, () => null)[0]).toMatchObject({ x: 0, y: 0 });
    play.apply([{ k: "p", ...pawn("me", 0, 0, 1), trap: PLAY + 8000 }], 2000);
    expect(play.shows(2100, () => null)[0]).toMatchObject({ x: 0, y: 1 });
    play.apply([{ k: "p", ...pawn("me", 0, 0, 0) }], 9000);
    expect(play.shows(9000, () => null)[0]).toMatchObject({ x: 0, y: 0 });
  });

  it("walks the others where the server says, and shows water and broken crates for a while", () => {
    const { play } = playing();
    play.apply([{ k: "m", seat: 1, x: 3, y: 2 }], 1000);
    const ann = () => play.shows(1125, () => null)[1];
    expect(ann()).toMatchObject({ x: 3.5, y: 2, facing: 2, flip: true, walking: true });
    const before = play.maze;
    play.apply([{ k: "x", ids: [], cells: [0, 1], crates: [1], drops: [] }], 2000);
    expect(play.maze).toBe(before + 1);
    expect(play.blasts).toHaveLength(2);
    play.shows(2000 + 500 + 241, () => null);
    expect(play.blasts).toHaveLength(0);
    expect(play.breaking).toHaveLength(0);
  });

  it("drops a kernel by asking the server", () => {
    const { play, send } = playing();
    play.drop(PLAY);
    expect(send).toHaveBeenCalledWith("pop.drop", {});
  });
});

describe("pictures", () => {
  it("has a frame for every way to look and every step, PETs included", () => {
    expect(PET_SHOTS).toHaveLength(SHEET.columns * SHEET.rows);
    expect(PET_SHOTS.filter(({ clip }) => clip === "run")).toHaveLength(18);
    expect(frameOf(0, false, 0)).toBe(0);
    expect(frameOf(2, true, 0)).toBe(18);
    expect(frameOf(1, true, 70 * 5)).toBe(15);
    // Less motion: no stepping in place.
    expect(frameOf(1, false, 500, true)).toBe(8);
  });

  it("opens the splash fast, holds it and lets it shrink away; a balloon swells over its fuse", () => {
    expect(puffSize(-1, 450)).toBe(0);
    expect(puffSize(200, 450)).toBe(1);
    expect(puffSize(450 + 120, 450)).toBeCloseTo(0.5);
    expect(puffSize(450 + 241, 450)).toBe(0);
    expect(fuse(2500, 0, 2500)).toBe(0);
    expect(fuse(2500, 2500, 2500)).toBe(1);
  });
});
