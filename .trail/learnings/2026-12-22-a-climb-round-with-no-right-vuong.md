---
title: A climb round with no right answer is asked again
author: Vuong
date: 2026-12-22
branch: fix/climb-bugs-1222
id: l-b9e9ae2d
scope: repo
status: active
replaces: l-539e7f53
src: agent
touches:
  - src/features/games/climb/engine/climb-rounds.ts
  - src/features/games/climb/engine/climb-scene.ts
  - src/features/games/climb/student/use-rounds.ts
---

Decided (issue #261, replaces the old 'all wrong means the fall goes on'): in START, QUICK, HEARTS and FALL, 0 right answers pays nothing and the same kind of round is asked again (repeats() in climb-rounds.ts), because guessing fast paid better than reading. A HEARTS round gives one heart per right answer. The other rules of the older learning still hold: three hearts, map hazards, catapult after a deep fall. No backend change: the server deals each round from the player's queue (GameEngine.openRound), so a repeat gets the next questions; with a quiz of 3 or fewer they are the same ones. Watch out: useRounds keeps the last round in a ref that must be set in useLayoutEffect, because ClimbPlay (the child) asks again from its own effect, which runs before the parent's effects; with useEffect the engine waits for ever on the closed round. The swing game still uses ROUND.heartsDrop and still lets 0 right go on.
