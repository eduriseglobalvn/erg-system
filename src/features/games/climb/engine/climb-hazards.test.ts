import { describe, expect, it } from "vitest";

import { crackState, hazardEffect, hazardHit, outOfFences, BEAM, beamState, BOLT, boltState, headBumps, SNOW, snowHits, snowLoad, snowSpots, ICICLE, icicleAt, logAt, sawAt, SPORE, sporeState, throwerAt, WIND, windAt, windPush, type Hazard } from "@/features/games/climb/engine/climb-hazards";
import { CLIMB_MAPS, type MapId } from "@/features/games/climb/engine/climb-level";
import { artUrl, SKINS } from "@/features/games/climb/engine/climb-skins";

describe("climb hazards", () => {
  it("a fence hurts on the ground and can be jumped", () => {
    const fence: Hazard = { kind: "fence", x: 500, h: 100 };
    expect(hazardHit(fence, { x: 480, h: 100 }, 0)).not.toBeNull();
    expect(hazardHit(fence, { x: 500, h: 170 }, 0)).toBeNull();
    expect(hazardHit(fence, { x: 600, h: 100 }, 0)).toBeNull();
  });

  it("nobody lands or stays inside a fence", () => {
    const fence: Hazard = { kind: "fence", x: 500, h: 100 };
    for (const x of [470, 500, 530]) expect(hazardHit(fence, { x: outOfFences(x, 100, [fence]), h: 100 }, 0)).toBeNull();
    expect(outOfFences(470, 100, [fence])).toBeLessThan(500);
    expect(outOfFences(700, 100, [fence])).toBe(700);
    expect(outOfFences(500, 230, [fence])).toBe(500);
    for (const id of Object.keys(CLIMB_MAPS) as MapId[]) {
      const { path, hazards } = CLIMB_MAPS[id];
      for (const ledge of path) expect(Math.abs(outOfFences(ledge.x, ledge.h, hazards) - ledge.x), `${id} ${ledge.h}`).toBeLessThan(ledge.half);
    }
  });

  it("a beam warns before it burns", () => {
    const beam = { kind: "beam", x: 500, h: 0 } as const;
    expect(beamState(beam, 0)).toBe("off");
    expect(beamState(beam, BEAM.off + 0.1)).toBe("warn");
    expect(hazardHit(beam, { x: 500, h: 0 }, BEAM.off + 0.1)).toBeNull();
    expect(hazardHit(beam, { x: 500, h: 0 }, BEAM.off + BEAM.warn + 0.1)).not.toBeNull();
  });

  it("a saw shuttles between its two ends", () => {
    const saw = { kind: "saw", x: 100, h: 0, to: { x: 100, h: 200 }, period: 4 } as const;
    expect(sawAt(saw, 0).h).toBeCloseTo(0);
    expect(sawAt(saw, 2).h).toBeCloseTo(200);
    expect(hazardHit(saw, { x: 100, h: 180 }, 0)).toBeNull();
    expect(hazardHit(saw, { x: 100, h: 180 }, 2)).not.toBeNull();
  });

  it("a log swings to both sides and is lowest in the middle", () => {
    const log = { kind: "log", x: 500, h: 600, length: 500, swing: 0.4, period: 4 } as const;
    expect(logAt(log, 0)).toMatchObject({ x: 500, h: 100 });
    expect(logAt(log, 1).x).toBeGreaterThan(650);
    expect(logAt(log, 3).x).toBeLessThan(350);
    expect(hazardHit(log, { x: 500, h: 40 }, 0)).not.toBeNull();
    expect(hazardHit(log, { x: 500, h: 40 }, 1)).toBeNull();
  });

  it("a thrower aims first, and only its ball hurts", () => {
    const thrower = { kind: "thrower", x: 100, h: 0, facing: 1 } as const;
    expect(throwerAt(thrower, 0.1)).toEqual({ armed: true, ball: null });
    const { ball } = throwerAt(thrower, 1.2);
    expect(hazardHit(thrower, { x: ball!.x, h: ball!.h - 60 }, 1.2)).toEqual(ball);
    expect(hazardHit(thrower, { x: 100, h: 0 }, 1.2)).toBeNull();
  });

  it("an icicle shakes first and hurts only while it falls", () => {
    const icicle: Hazard = { kind: "icicle", x: 500, h: 300, drop: 208 };
    const under = { x: 500, h: 0 };
    expect(icicleAt(icicle, ICICLE.hang + 0.1).state).toBe("shake");
    expect(hazardHit(icicle, { x: 500, h: 200 }, ICICLE.hang + 0.1)).toBeNull();
    const hits = [0.1, 0.2, 0.3, 0.4, 0.5].map((s) => hazardHit(icicle, under, ICICLE.hang + ICICLE.shake + s));
    expect(hits.slice(0, 3)).toEqual([null, null, null]);
    expect(hits[4]).not.toBeNull();
    expect(hazardHit(icicle, { x: 560, h: 0 }, ICICLE.hang + ICICLE.shake + 0.5)).toBeNull();
    expect(icicleAt(icicle, ICICLE.hang + ICICLE.shake + 0.8).state).toBe("gone");
  });

  it("a cracked ledge shakes, breaks and grows back", () => {
    expect([undefined, 0.5, 2, 10].map((since) => crackState(since))).toEqual(["whole", "shaking", "gone", "whole"]);
  });

  it("a map may give its cracked ledges other timings", () => {
    const slow = { holds: 1.5, gone: 2.5 };
    expect([0.5, 1.4, 2, 3.9, 4.1].map((since) => crackState(since, slow))).toEqual(["shaking", "shaking", "gone", "gone", "whole"]);
  });

  it("a spore mushroom swells first, and its cloud makes dizzy instead of hurting", () => {
    const spore: Hazard = { kind: "spore", x: 500, h: 100 };
    const near = { x: 560, h: 100 };
    expect(sporeState(spore, 0)).toBe("rest");
    expect(sporeState(spore, SPORE.rest + 0.1)).toBe("warn");
    expect(hazardHit(spore, near, SPORE.rest + 0.1)).toBeNull();
    expect(hazardHit(spore, near, SPORE.rest + SPORE.warn + 0.1)).not.toBeNull();
    expect(hazardHit(spore, { x: 700, h: 100 }, SPORE.rest + SPORE.warn + 0.1)).toBeNull();
    expect(hazardEffect(spore)).toBe("dizzy");
    expect(hazardEffect({ kind: "fence", x: 0, h: 0 })).toBe("hurt");
  });

  it("lightning marks its spot first, then strikes the whole column above it", () => {
    const bolt: Hazard = { kind: "bolt", x: 500, h: 100 };
    expect(boltState(bolt, 0)).toBe("rest");
    expect(boltState(bolt, BOLT.rest + 0.1)).toBe("warn");
    expect(hazardHit(bolt, { x: 500, h: 100 }, BOLT.rest + 0.1)).toBeNull();
    const strike = BOLT.rest + BOLT.warn + 0.1;
    expect(hazardHit(bolt, { x: 500, h: 100 }, strike)).not.toBeNull();
    expect(hazardHit(bolt, { x: 510, h: 100 + 3 * 130 }, strike)).not.toBeNull();
    expect(hazardHit(bolt, { x: 545, h: 100 }, strike)).toBeNull();
    expect(hazardHit(bolt, { x: 500, h: 0 }, strike)).toBeNull();
    expect(boltState({ ...bolt, phase: 1 }, BOLT.rest - 0.5)).toBe("warn");
  });

  it("snow under a ledge shakes when a head bumps it, falls on whoever is still under it, and grows back", () => {
    const ledge = { x: 500, h: 300, half: 115 };
    expect(snowSpots(ledge)).toEqual([430, 500, 570]);
    expect(headBumps(ledge, 520, 210, 230)).toBe(true);
    expect(headBumps(ledge, 520, 230, 250)).toBe(false);
    expect(headBumps(ledge, 520, 230, 210)).toBe(false);
    expect(headBumps(ledge, 700, 210, 230)).toBe(false);
    expect([undefined, 0.2, 0.5, 2, SNOW.back + 0.1].map((since) => snowLoad(since).state)).toEqual(["hang", "shake", "fall", "gone", "hang"]);
    expect(snowLoad(0.55).fall).toBeCloseTo(30);
    const under = { x: 500, h: 170 };
    expect(snowHits(under, 500, 300, 0.2)).toBe(false);
    expect(snowHits(under, 500, 300, 0.45)).toBe(true);
    expect(snowHits({ x: 560, h: 170 }, 500, 300, 0.45)).toBe(false);
    expect(snowHits({ x: 500, h: 300 }, 500, 300, 0.45)).toBe(false);
    expect(snowHits(under, 500, 300, 2)).toBe(false);
  });

  it("the snowy ledges of the snow map hang over the route: a jump from a ledge one or two below goes through them", () => {
    const { path } = CLIMB_MAPS.snow;
    const snowy = path.filter((ledge) => ledge.snowy);
    expect(snowy.map((ledge) => ledge.h)).toEqual([390, 910, 1300, 1430, 1950]);
    // 24 px: how far a running jump gets before the head is one ledge up.
    for (const ledge of snowy) expect(path.some((below) => ledge.h - below.h > 0 && ledge.h - below.h <= 260 && Math.abs(below.x - ledge.x) < below.half + ledge.half + 24), `ledge at ${ledge.h}`).toBe(true);
    expect(Object.values(CLIMB_MAPS).filter((map) => map.path.some((ledge) => ledge.snowy)).map((map) => map.id)).toEqual(["snow"]);
  });

  it("the wind warns, blows, rests, and then blows the other way", () => {
    const period = WIND.calm + WIND.warn + WIND.gust;
    expect(windAt(1)).toEqual({ state: "calm", side: 1 });
    expect(windAt(WIND.calm + 0.5)).toEqual({ state: "warn", side: 1 });
    expect(windPush(WIND.calm + 0.5)).toBe(0);
    expect(windPush(WIND.calm + WIND.warn + 1)).toBe(WIND.push);
    expect(windPush(period + 1)).toBe(0);
    expect(windAt(period + WIND.calm + 0.5)).toEqual({ state: "warn", side: -1 });
    expect(windPush(period + WIND.calm + WIND.warn + 1)).toBe(-WIND.push);
  });
});

it("lightning of the thunder map strikes only the ledge it is marked on, and no two bolts at once", () => {
  const { path, hazards } = CLIMB_MAPS.thunder;
  const bolts = hazards.filter((hazard) => hazard.kind === "bolt");
  expect(bolts).toHaveLength(7);
  for (const bolt of bolts) {
    const struck = path.filter((ledge) => ledge.h >= bolt.h && ledge.h < bolt.h + BOLT.length && Math.abs(ledge.x - bolt.x) < ledge.half + BOLT.half + 17);
    expect(struck.map((ledge) => ledge.h), `bolt at ${bolt.x}`).toEqual([bolt.h]);
  }
  for (let time = 0; time < 7; time += 0.05) expect(bolts.filter((bolt) => boltState(bolt, time) === "strike").length).toBeLessThan(2);
});

describe.each(Object.keys(CLIMB_MAPS) as MapId[])("%s map", (id) => {
  const map = CLIMB_MAPS[id];

  it("fences, beams and throwers stand on a ledge", () => {
    const ledges = [...map.path, ...map.side];
    for (const hazard of map.hazards) {
      if ("to" in hazard || hazard.kind === "log") continue;
      // An icicle hangs over a ledge and its tip stops on it.
      const h = hazard.kind === "icicle" ? hazard.h - hazard.drop - ICICLE.length : hazard.h;
      expect(ledges.some((ledge) => ledge.h === h && Math.abs(ledge.x - hazard.x) < ledge.half)).toBe(true);
    }
  });

  it("has a picture for everything on it", () => {
    const extras = [...(map.wind ? ["gust"] : []), ...(map.path.some((ledge) => ledge.belt) ? ["belt"] : []), ...(map.streams ? ["stream"] : []), ...(map.bubbles ? ["bubbles"] : []), ...(map.path.some((ledge) => ledge.snowy) ? ["snow-load"] : [])];
    for (const key of [...map.path, ...map.side].map((ledge) => ledge.art).concat(map.hazards.map((hazard) => hazard.kind) as never[], extras as never[])) {
      expect(SKINS[id].art[key], key).toBeDefined();
      expect(artUrl(id, key)).toContain(key);
    }
  });
});
