---
title: Climb map widening keeps the summit ledge at its original gap
author: Vuong
date: 2026-12-17
branch: claude/game
id: l-3b57c850
scope: repo
status: active
src: agent
touches:
  - src/platform/workspaces/workspace-route.ts
  - src/features/games/climb/engine/climb-level.ts
---

## Decided
The climb maps are authored for a 1280 px world and stretched sideways at load time to the wider world, so the camera pulls back and everything looks smaller without redrawing three maps. Every ledge, side ledge, hazard and heart is stretched around the centre, except the summit ledge: it keeps its original horizontal distance from the ledge below it.

## Tried and ruled out
Stretching the summit ledge like the others: it sits higher than a normal step, and stretched it ends up 247 to 309 px away, past the ~200 px a double jump reaches, so the reachability test fails on all three maps.

## Watch out
Raising the world width again widens every gap; rerun the "every ledge reachable" test. Rope and carry offsets in the mate logic are fixed pixel values and were not re-checked at the new scale. Difficulty does not yet rise with each new stage.

In the code: src/features/games/climb/engine/climb-level.ts (widen, widenX, WIDEN), CLIMB.worldWidth 1700 in climb-physics.ts, camera uses SEEN in climb-scene.ts, test climb-physics.test.ts.
