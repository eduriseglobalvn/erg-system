---
title: "Climb map: widen ledges with filler steps, keep the summit gap, speed hazards per stage"
author: Vuong
date: 2026-12-17
branch: claude/game
id: l-a6e2b6de
scope: repo
status: active
src: agent
touches:
  - src/platform/workspaces/workspace-route.ts
---

## Decided
- The climb world is wider than the camera; the camera follows the climber sideways. When widening pushes two ledges too far apart, small ledges at the same height are inserted, which makes the side runs.
- Difficulty per stage speeds the hazard clock (12% per stage, max 1.6x) instead of adding new hazards, so every map's layout stays tested as is.

## Tried and ruled out
- Widening the summit ledge too: the last jump is taller than normal and became unreachable even with a double jump. The summit keeps its old spacing.

## Watch out
- Browser tools only tap keys, so a played-through check cannot hold a direction; camera-follow was checked by tests and reading, not by playing.

In the code:
- climb-level.ts: STEP_GAP = 180, withSteps(), STAGE_TEMPO { step: 0.12, max: 1.6 }
- climb-scene.ts: SEEN width 1700, hazardClock = clock * tempo; physics worldWidth 2600
- climb-physics.test.ts "every ledge reachable" covers the filler steps
