import { describe, expect, it } from "vitest";

import { answerOf, idleMoment, momentOf, sayOf, visitWords } from "@/features/games/sea/engine/sea-talk";
import type { SeaShell, SeaView } from "@/features/games/sea/engine/sea-view";

const rival = (id: string) => ({ id, name: id, sunk: [] });
const view = (more: Partial<SeaView>) => ({ turn: 1, phase: "ASK", side: 8, right: null, shells: 0, ready: true, mine: { no: 1, ships: [[0, 1]], shot: Array(64).fill(0) }, rivals: [rival("b"), rival("c")], shots: [], ...more }) as unknown as SeaView;
const shell = (by: string, to: string, hit: boolean, sunk = false): SeaShell => ({ by, to, cell: 5, hit, sunk });

describe("what the PETs say", () => {
  it("has a word for what happens to its owner", () => {
    expect(momentOf(null, view({ phase: "PLACE", turn: 0, ready: false }))).toBe("place");
    expect(momentOf(view({ phase: "PLACE", turn: 0, ready: false }), view({ phase: "PLACE", turn: 0 }))).toBe("ready");
    expect(momentOf(view({}), view({ right: true, shells: 2 }))).toBe("right");
    expect(momentOf(view({}), view({ right: true, shells: 3 }))).toBe("streak");
    expect(momentOf(view({}), view({ right: false }))).toBe("wrong");
    const fire = view({ phase: "FIRE", right: true, shells: 2 });
    expect(momentOf(view({ right: true, shells: 2 }), fire)).toBe("aim");
    expect(momentOf(fire, { ...fire, shots: [shell("me", "b", false)] })).toBe("miss");
    expect(momentOf(fire, { ...fire, shots: [shell("b", "me", true)] })).toBe("hurt");
    expect(momentOf(fire, { ...fire, shots: [shell("b", "me", true, true)] })).toBe("lost");
  });

  it("greets a new level, a treasure and the lightning", () => {
    const place = view({ phase: "PLACE", ready: false, level: 2, champions: ["b"] });
    expect(momentOf(view({ phase: "SHOW" }), place)).toBe("level");
    expect(momentOf(view({ phase: "SHOW" }), { ...place, champions: ["me"] })).toBe("champion");
    const fire = view({ phase: "FIRE", right: true, shells: 2 });
    expect(momentOf(fire, { ...fire, shots: [{ ...shell("me", "b", false), chest: true }] })).toBe("chest");
    expect(momentOf(fire, { ...fire, shots: [shell("lightning", "me", true)] })).toBe("lightning");
    expect(momentOf(fire, { ...fire, shots: [shell("lightning", "b", false)] })).toBeNull();
    expect(answerOf(fire, { ...fire, shots: [shell("lightning", "b", true)] }, 0)).toBeNull();
  });

  it("leaves a hit to the visit, and stays quiet when nothing happened", () => {
    const fire = view({ phase: "FIRE", right: true, shells: 2 });
    expect(momentOf(fire, { ...fire, shots: [shell("me", "b", true)] })).toBeNull();
    expect(momentOf(fire, { ...fire, shots: [shell("b", "c", true)] })).toBeNull();
    expect(momentOf(fire, fire)).toBeNull();
    expect(idleMoment(fire)).toBe("aimIdle");
    expect(idleMoment(view({ right: true }))).toBe("wait");
  });

  it("lets the PET that was hit answer back, never the player's own", () => {
    const fire = view({ phase: "FIRE", right: true, shells: 2 });
    expect(answerOf(fire, { ...fire, shots: [shell("me", "b", true)] }, 0)).toEqual({ id: "b", words: sayOf("hurt", 0) });
    expect(answerOf(fire, { ...fire, shots: [shell("b", "me", true)] }, 0)).toBeNull();
  });

  it("names the owner of a rival's PET and does not repeat itself", () => {
    expect(visitWords(shell("b", "me", true), 1, "Bình").cheer).toMatch(/^Bình /);
    expect(sayOf("hurt", 1)).not.toBe(sayOf("hurt", 2));
  });
});
