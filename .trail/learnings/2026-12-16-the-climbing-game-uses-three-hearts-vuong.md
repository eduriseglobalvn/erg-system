---
title: "The climbing game uses three hearts, map hazards and a catapult instead of falling to zero"
author: Vuong
date: 2026-12-16
branch: claude/game
id: l-539e7f53
scope: repo
status: active
src: agent
touches:
  - scripts/game-art/climb/pack.py
  - scripts/game-art/climb/sprites.py
  - src/features/games/climb/assets/art.json
  - src/features/games/climb/dev/preview-climb.tsx
  - src/features/games/climb/engine/climb-level.ts
  - src/features/games/climb/engine/climb-physics.test.ts
  - src/features/games/climb/engine/climb-physics.ts
  - src/features/games/climb/engine/climb-rounds.test.ts
  - src/features/games/climb/engine/climb-rounds.ts
  - src/features/games/climb/engine/climb-scene.ts
---

## Decided
The owner set these rules: the way up zigzags; three hearts; touching an obstacle or a fence costs one; with no hearts left, three questions give back as many hearts as right answers; a deep fall asks three questions, any right answer lets a catapult shoot the player back to the old spot, all wrong means the fall goes on. Obstacles depend on the map: snow, desert, forest.

The numbers around those rules were chosen by Claude, not the owner, so they may be tuned freely: how deep a deep fall is, the drop after three wrong answers, the seconds without harm, the shield for three right answers, hearts to pick up and ice ledges that break.

Obstacles are functions of the clock, not simulated objects, so a server or another player's screen can show the same thing.

In the code: src/features/games/climb/engine/climb-hazards.ts, climb-level.ts (SNOW_MAP), climb-rounds.ts (ROUND).

## Tried and ruled out
The Peak Rush rule, back to 0 m after every knock-out: replaced by the owner's rules above.

## Watch out
Each map needs its own rendered obstacles: scripts/game-art/climb/sprites.py draws them and pack.py packs only the pictures present in its input folder, so one map can be redone without rendering the rest.
