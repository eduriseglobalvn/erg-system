---
title: Phố Tri Thức shows the table the server keeps; only countdown numbers tick
author: Vuong
date: 2026-12-24
branch: feat/town-turns
id: l-af0f8af1
scope: repo
status: active
src: agent
touches:
  - public/pets3d/gautrucdo/s4/idle.glb
  - scripts/design-token-baseline.json
  - src/features/games/game-types.ts
  - src/features/games/room-state.ts
  - src/features/games/teacher/game-catalog.ts
  - src/features/games/teacher/settings-step.tsx
  - src/features/games/town/engine/start-town.ts
  - src/features/games/town/engine/town-board.ts
  - src/features/games/town/engine/town-draw.ts
  - src/features/games/town/engine/town-stage-3d.ts
---

The school and the three building levels of the 3D board are ready-made GLB models in public/games/town (made with Tripo, 0.67 MB in all, meshopt), loaded by townModel() in town-models.ts. They arrive with the front along +x, so town-stage-3d.ts turns them -90 degrees about y. A building on a plot is a tinted() clone that shares the model's geometry and textures, so free() disposes only its materials (userData.shared); disposing more would blank every other building. The coded shapes (school(), building()) stay because they show until the file arrives and when it fails. Gloss comes from one PMREM RoomEnvironment made at start (shine()), not from post-processing or shadows, because the board must keep drawing on demand on 4 GB school computers.

## Decided
- The project owner rejected the first version on 24 Dec 2026 (everybody rolled at once, "no turns, boring"). The game is turn-based at tables of 3-4 and the client decides nothing: it reads the `town` message (the table) and sends wishes (`town.roll`, `town.go`, `town.answer`, `town.bid`, `town.upgrade`, `town.fly`, `town.shield`, `town.pet`).
- The PET is the piece and only a look: the 2D art `public/pets/<species>/s<stage>/idle.webp` stands up as a sprite; a species with a model in `public/pets3d` (so far the red panda, stage 4) is loaded as 3D, with the loader fetched only then. A player without a hatched PET walks a school thing.
- `?pet=<species>:<stage>` in the address tries a look, like `?scene=` and `?flat`.

## Tried and ruled out
- Reading the game clock (`useNow`) in the match component: the whole match, the HUD and the homework player redrew four times a second, and the player's "wrong answer moves on by itself" timer restarted every time because its callbacks changed. Now only `TableTimer` (the number of seconds) ticks, and what the question card gets is memoised.
- Client-side rules, the table sync between browsers and the localStorage save of the first version: deleted.

## Watch out
- The order of the 32 squares and the 8 cards in `town-board.ts` must match `TownBoard.java` on the server.
- An ask is told apart by `startsAt`, not by the question id: the same question comes round again when the set is short.
- Hidden test browsers draw WebGL in software (about 10 frames a second with this board) and clicks time out; check the flow with `?flat`, the look with a few screenshots.

In the code: `src/features/games/town/` (`engine/town-table.ts`, `student/town-match.tsx`, `student/town-hud.tsx`, `engine/town-stage-3d.ts`).
