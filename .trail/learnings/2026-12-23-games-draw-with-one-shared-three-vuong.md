---
title: Games draw with one shared three.js stage; Phaser is removed and the Hack field is plain SVG
author: Vuong
date: 2026-12-23
branch: feat/swing-three
id: l-cd28bdaa
scope: repo
status: active
replaces: l-09b91401
src: agent
touches:
  - bun.lock
  - package.json
  - src/app/pages/student/student-game-room-page.tsx
  - src/features/games/climb/engine/climb-knight.ts
  - src/features/games/climb/engine/climb-mate.ts
  - src/features/games/climb/engine/climb-physics.ts
  - src/features/games/climb/engine/climb-scene.ts
  - src/features/games/climb/engine/start-climb.ts
  - src/features/games/climb/student/climb-room.tsx
---

## Decided
Phaser is no longer a dependency. Leo núi and Vượt vách draw through one shared three.js stage; the Hack class-network field is a plain SVG component because it is a still picture with name tags and buttons, which SVG gives keyboard access for free.

## Tried and ruled out
Drawing the Hack field in WebGL too: no visual gain for one flat picture, and the pick-a-target tags would lose keyboard and screen-reader access.

## Watch out
A new game scene should build on the shared stage instead of adding another engine. The stage keeps art premultiplied and steps resolution down on slow machines; it never steps back up.

In the code: src/features/games/stage.ts, src/features/games/hack/machine/firewall-field.tsx, package.json (three, no phaser).
