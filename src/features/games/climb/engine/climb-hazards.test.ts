import { describe, expect, it } from "vitest";

import { ARROW, arrowAt, LAVA, lavaBack, lavaLevel, lavaStart, LIGHT, lightRadius, touches, arrowFrom, arrowHit, crackState, FADE, fadeState, GHOST, ghostShown, hazardEffect, hazardHit, MUD, mudAt, outOfFences, SINK, sinkStep, SPIDER, spiderAt, BEAM, beamState, BOLT, boltState, headBumps, SNOW, snowHits, snowLoad, snowSpots, ICICLE, JETS, icicleAt, logAt, sawAt, SPORE, sporeState, throwerAt, WIND, windAt, windPush, type Hazard } from "@/features/games/climb/engine/climb-hazards";
import { CLIMB_MAPS, type MapId } from "@/features/games/climb/engine/climb-level";
import { CLIMB } from "@/features/games/climb/engine/climb-physics";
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

  it("a geyser washes off instead of hurting, a lightning rod strikes wide but briefly", () => {
    const geyser = { kind: "geyser", x: 500, h: 0 } as const;
    const rod = { kind: "rod", x: 500, h: 0 } as const;
    const on = ({ off, warn }: { off: number; warn: number }) => off + warn + 0.05;
    expect(hazardHit(geyser, { x: 500, h: 0 }, JETS.geyser.off + 0.1)).toBeNull();
    expect(hazardHit(geyser, { x: 500, h: 0 }, on(JETS.geyser))).not.toBeNull();
    expect(hazardEffect(geyser)).toBe("wash");
    expect(hazardHit(rod, { x: 560, h: 0 }, on(JETS.rod))).not.toBeNull();
    expect(hazardHit(rod, { x: 560, h: 0 }, on(JETS.rod) + JETS.rod.on)).toBeNull();
    expect(hazardEffect(rod)).toBe("hurt");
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

  it("a spider shakes first, drops on its thread to the chest of whoever stands under it, and climbs back", () => {
    const spider: Hazard = { kind: "spider", x: 500, h: 300 + SPIDER.over + 200, drop: 200 };
    const under = { x: 500, h: 300 };
    expect(spiderAt(spider, 1).state).toBe("hide");
    expect(spiderAt(spider, SPIDER.hide + 0.1)).toEqual({ state: "warn", h: spider.h });
    expect(hazardHit(spider, under, SPIDER.hide + 0.1)).toBeNull();
    const low = SPIDER.hide + SPIDER.warn + SPIDER.drop + 0.1;
    expect(spiderAt(spider, low)).toEqual({ state: "low", h: 300 + SPIDER.over });
    expect(hazardHit(spider, under, low)).not.toBeNull();
    expect(hazardHit(spider, { x: 560, h: 300 }, low)).toBeNull();
    const back = low + SPIDER.low + SPIDER.climb - 0.2;
    expect(spiderAt(spider, back).state).toBe("climb");
    expect(hazardHit(spider, under, back)).toBeNull();
    // On its way up it still hurts who jumps into it.
    expect(hazardHit(spider, { x: 500, h: spiderAt(spider, back).h - 40 }, back)).not.toBeNull();
  });

  it("a mud bubble swells first, and only its pop hurts", () => {
    const mud: Hazard = { kind: "mud", x: 500, h: 100 };
    const near = { x: 540, h: 100 };
    expect(mudAt(mud, 1)).toEqual({ state: "rest", size: 0 });
    expect(mudAt(mud, MUD.rest + MUD.swell / 2).state).toBe("swell");
    expect(mudAt(mud, MUD.rest + MUD.swell / 2).size).toBeCloseTo(0.5);
    expect(hazardHit(mud, near, MUD.rest + MUD.swell / 2)).toBeNull();
    const pop = MUD.rest + MUD.swell + 0.1;
    expect(hazardHit(mud, near, pop)).not.toBeNull();
    expect(hazardHit(mud, { x: 600, h: 100 }, pop)).toBeNull();
    expect(hazardHit(mud, { x: 500, h: 200 }, pop)).toBeNull();
  });

  it("a ghost drifts between its two ends and hurts only while it is all there", () => {
    const ghost: Hazard = { kind: "ghost", x: 100, h: 50, to: { x: 300, h: 50 }, period: 4 };
    expect(ghostShown(ghost, 1)).toBe(1);
    expect(ghostShown(ghost, GHOST.seen + GHOST.fade / 2)).toBeCloseTo(0.5);
    expect(ghostShown(ghost, GHOST.seen + GHOST.fade + 0.1)).toBe(0);
    expect(ghostShown(ghost, GHOST.seen + GHOST.fade + GHOST.away + GHOST.fade / 2)).toBeCloseTo(0.5);
    const at = (time: number) => ({ x: sawAt(ghost, time).x, h: 10 });
    expect(hazardHit(ghost, at(1), 1)).not.toBeNull();
    expect(hazardHit(ghost, { x: 300, h: 10 }, 1)).toBeNull();
    for (const time of [GHOST.seen + 0.1, GHOST.seen + GHOST.fade + 0.5, GHOST.seen + GHOST.fade + GHOST.away + 0.4]) expect(hazardHit(ghost, at(time), time)).toBeNull();
  });

  it("a sinking ledge goes down slowly under the feet, stops at its depth and comes back up faster", () => {
    expect(sinkStep(0, true, 1)).toBe(SINK.speed);
    expect(sinkStep(SINK.depth - 1, true, 1)).toBe(SINK.depth);
    expect(sinkStep(SINK.depth, false, 1)).toBe(SINK.depth - SINK.rise);
    expect(sinkStep(10, false, 1)).toBe(0);
    expect(SINK.depth / SINK.speed).toBeGreaterThan(2);
  });

  it("a pressure plate warns, then its arrow flies along the row and hurts only where it is", () => {
    const plate = { x: 1000, h: 300 };
    const flight = (2 * ARROW.reach) / ARROW.speed;
    expect(arrowAt(undefined).state).toBe("ready");
    expect(arrowAt(ARROW.warn - 0.1).state).toBe("warn");
    expect(arrowHit(plate, 1, { x: arrowFrom(1000, 1), h: 300 }, ARROW.warn - 0.1)).toBeNull();
    const half = ARROW.warn + flight / 2;
    expect(arrowAt(half)).toEqual({ state: "fly", along: ARROW.reach });
    expect(arrowHit(plate, 1, plate, half)).toEqual(plate);
    expect(arrowHit(plate, -1, plate, half)).toEqual(plate);
    // Early in the flight it is still on its way; a jump is over it; the row above is safe.
    expect(arrowHit(plate, 1, plate, ARROW.warn + 0.1)).toBeNull();
    expect(arrowHit(plate, 1, { x: arrowFrom(1000, 1) + 90, h: 300 }, ARROW.warn + 0.1)).not.toBeNull();
    expect(arrowHit(plate, 1, { x: 1000, h: 300 + ARROW.high }, half)).toBeNull();
    expect(arrowAt(ARROW.warn + flight + 0.1).state).toBe("rest");
    expect(arrowAt(ARROW.warn + flight + ARROW.rest).state).toBe("ready");
  });

  it("a fading ledge is solid, flickers as a warning and is gone, and one half a cycle ahead is solid meanwhile", () => {
    const cycle = FADE.solid + FADE.flicker + FADE.gone;
    expect([0.1, FADE.solid + 0.1, FADE.solid + FADE.flicker + 0.1, cycle + 0.1].map((time) => fadeState(0, time))).toEqual(["solid", "flicker", "gone", "solid"]);
    for (let time = 0; time < cycle; time += 0.05) expect(fadeState(0, time) === "gone" && fadeState(cycle / 2, time) !== "solid", `at ${time}`).toBe(false);
  });

  it("lava waits, rises steadily, stops two ledges under the summit, and drops back under a climber it let go", () => {
    const lava = lavaStart(100);
    expect([100, 100 + LAVA.grace].map((clock) => lavaLevel(lava, clock, 2500))).toEqual([LAVA.start, LAVA.start]);
    expect(lavaLevel(lava, 100 + LAVA.grace + 10, 2500)).toBe(LAVA.start + 10 * LAVA.speed);
    expect(lavaLevel(lava, 5000, 2500)).toBe(2500 - LAVA.below);
    // A normal climb is a ledge (130 px) in three seconds: more than twice as fast.
    expect(LAVA.speed).toBeLessThan(130 / 3 / 2);

    const letGo = lavaBack(lava, 150, 2500, 900);
    expect(lavaLevel(letGo, 150, 2500)).toBe(900 - LAVA.back);
    expect(lavaLevel(letGo, 160, 2500)).toBe(900 - LAVA.back + 10 * LAVA.speed);
    // Far above the lava nothing changes, and a round inside the grace does not end it.
    expect(lavaLevel(lavaBack(lava, 150, 2500, 2400), 150, 2500)).toBe(lavaLevel(lava, 150, 2500));
    expect(lavaLevel(lavaBack(lava, 101, 2500, 600), 100 + LAVA.grace, 2500)).toBe(LAVA.start);
  });

  it("the light is small, widens right after a crystal, holds five seconds and eases back", () => {
    expect(lightRadius(undefined)).toBe(LIGHT.radius);
    expect(lightRadius(0)).toBe(LIGHT.radius);
    expect([LIGHT.grow, 2, LIGHT.seconds].map(lightRadius)).toEqual([LIGHT.wide, LIGHT.wide, LIGHT.wide]);
    expect(lightRadius(LIGHT.seconds + LIGHT.back / 2)).toBeCloseTo((LIGHT.radius + LIGHT.wide) / 2);
    expect(lightRadius(LIGHT.seconds + LIGHT.back)).toBe(LIGHT.radius);
  });

  it("a crystal or a heart is touched by walking or jumping through it, not from a ledge away", () => {
    expect(touches({ x: 500, h: 100 }, { x: 540, h: 170 })).toBe(true);
    expect(touches({ x: 500, h: 100 }, { x: 500, h: 300 })).toBe(false);
    expect(touches({ x: 500, h: 100 }, { x: 600, h: 170 })).toBe(false);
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

it("the webs of the web map are never two ledges in a row, and no spider drops into one", () => {
  const { path, hazards } = CLIMB_MAPS.web;
  const webs = path.map((ledge) => Boolean(ledge.sticky));
  expect(webs.filter(Boolean)).toHaveLength(6);
  expect(webs.some((web, i) => web && webs[i + 1])).toBe(false);
  expect(path.filter((ledge) => ledge.sticky).every((ledge) => ledge.art === "ledge-web")).toBe(true);
  const spiders = hazards.filter((hazard) => hazard.kind === "spider");
  expect(spiders).toHaveLength(4);
  for (const spider of spiders) expect(path.find((ledge) => ledge.h === spider.h - spider.drop - SPIDER.over && Math.abs(ledge.x - spider.x) < ledge.half)?.sticky, `spider at ${spider.h}`).toBeUndefined();
});

it("every other ledge of the swamp map sinks, and nothing stands on a ledge that does", () => {
  const { path, hazards } = CLIMB_MAPS.swamp;
  const sinking = path.filter((ledge) => ledge.sinks);
  expect(sinking).toHaveLength(8);
  expect(path.some((ledge, i) => ledge.sinks && path[i + 1].sinks)).toBe(false);
  expect(sinking.every((ledge) => ledge.art === "ledge-sink")).toBe(true);
  for (const hazard of hazards) expect(sinking.some((ledge) => ledge.h === hazard.h && Math.abs(ledge.x - hazard.x) < ledge.half), `${hazard.kind} at ${hazard.h}`).toBe(false);
  // The summit is a higher step: a jump and a second one still reach it from a raft that is all the way down.
  expect(160 + SINK.depth).toBeLessThan(2 * 130);
});

it("the plates of the pyramid map are never two ledges in a row, and each arrow starts inside the hall and flies to the nearer wall", () => {
  const { path } = CLIMB_MAPS.pyramid;
  const plates = path.filter((ledge) => ledge.arrow);
  expect(plates).toHaveLength(7);
  expect(path.some((ledge, i) => ledge.arrow && path[i + 1].arrow)).toBe(false);
  expect(plates.every((ledge) => ledge.art === "ledge-plate")).toBe(true);
  for (const plate of plates) {
    const from = arrowFrom(plate.x, plate.arrow!);
    expect(from, `plate at ${plate.h}`).toBeGreaterThan(CLIMB.edge);
    expect(from, `plate at ${plate.h}`).toBeLessThan(CLIMB.worldWidth - CLIMB.edge);
    expect(plate.arrow).toBe(plate.x < CLIMB.worldWidth / 2 ? -1 : 1);
  }
});

it("of two ghostly ledges in a row on the castle map one is always there, and the ground and the summit never fade", () => {
  const { path, hazards } = CLIMB_MAPS.castle;
  const ghostly = path.filter((ledge) => ledge.fades !== undefined);
  expect(ghostly).toHaveLength(9);
  expect(ghostly.every((ledge) => ledge.art === "ledge-ghost")).toBe(true);
  expect([path[0].fades, path[path.length - 1].fades]).toEqual([undefined, undefined]);
  path.forEach((ledge, i) => {
    const next = path[i + 1];
    if (ledge.fades === undefined || next?.fades === undefined) return;
    expect(next.fades, `ledges ${i} and ${i + 1}`).not.toBe(ledge.fades);
    for (let time = 0; time < FADE.solid + FADE.flicker + FADE.gone; time += 0.05) expect(fadeState(ledge.fades, time) === "gone" && fadeState(next.fades, time) === "gone", `at ${time}`).toBe(false);
  });
  // Nothing stands on a ledge that goes away under it.
  for (const hazard of hazards) expect(ghostly.some((ledge) => ledge.h === hazard.h && Math.abs(ledge.x - hazard.x) < ledge.half), `${hazard.kind} at ${hazard.h}`).toBe(false);
  expect(hazards.filter((hazard) => hazard.kind === "ghost")).toHaveLength(3);
});

describe.each(Object.keys(CLIMB_MAPS) as MapId[])("%s map", (id) => {
  const map = CLIMB_MAPS[id];

  it("fences, beams and throwers stand on a ledge", () => {
    const ledges = [...map.path, ...map.side];
    for (const hazard of map.hazards) {
      if ("to" in hazard || hazard.kind === "log") continue;
      // An icicle hangs over a ledge and its tip stops on it; a spider stops at the chest.
      const h = hazard.kind === "icicle" ? hazard.h - hazard.drop - ICICLE.length : hazard.kind === "spider" ? hazard.h - hazard.drop - SPIDER.over : hazard.h;
      expect(ledges.some((ledge) => ledge.h === h && Math.abs(ledge.x - hazard.x) < ledge.half)).toBe(true);
    }
  });

  it("has a picture for everything on it", () => {
    const extras = [...(map.wind ? ["gust"] : []), ...(map.path.some((ledge) => ledge.belt) ? ["belt"] : []), ...(map.streams ? ["stream"] : []), ...(map.bubbles ? ["bubbles"] : []), ...(map.path.some((ledge) => ledge.snowy) ? ["snow-load"] : []), ...(map.path.some((ledge) => ledge.arrow) ? ["slot", "arrow"] : []), ...(map.lava ? ["lava"] : []), ...(map.crystals ? ["crystal"] : [])];
    for (const key of [...map.path, ...map.side].map((ledge) => ledge.art).concat(map.hazards.map((hazard) => (hazard.kind in JETS ? "beam" : hazard.kind)) as never[], extras as never[])) {
      expect(SKINS[id].art[key], key).toBeDefined();
      expect(artUrl(id, key)).toContain(key);
    }
  });
});
