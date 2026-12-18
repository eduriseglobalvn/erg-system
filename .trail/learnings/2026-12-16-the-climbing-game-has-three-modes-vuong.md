---
title: "The climbing game has three modes: solo, team race and roped together"
author: Vuong
date: 2026-12-16
branch: claude/game
id: l-aaad57ae
scope: repo
status: active
src: agent
touches:
  - src/features/games/climb/engine/climb-physics.ts
  - src/features/games/climb/engine/climb-scene.ts
---

## Decided
The project owner wants all three modes; the teacher picks one when creating the room. Build order: solo, team race, then roped, because roped reuses team assignment and rescuing a teammate.
Proposed, not yet approved point by point: team score is the average height (a bigger team gains nothing); a roped group scores by its lowest member.
Roped play must survive slow school networks: the rope holds on to the ledge a teammate stands on, never to their live position, and each device simulates only its own player.

## Tried and ruled out
- Tying the rope to live positions: needs a constant fast stream and jerks with delay.
- One fall drags the whole group: one idle or disconnected student would block the others. Idle members are carried instead.

## Watch out
- The anchored rope is only a paper design; try it with two players on one keyboard and simulated delay before any server work.
- Roped groups send more messages than the other modes; measure server load first.

In the code: movement rules to extend are in `src/features/games/climb/engine/climb-physics.ts` (`stepClimber`), drawing in `src/features/games/climb/engine/climb-scene.ts`. No team or rope code exists yet.
