---
title: "The climbing game runs on Phaser 4 inside the LMS source, not in a separate repo"
author: Vuong
date: 2026-12-16
branch: claude/game
id: l-2698c404
scope: repo
status: active
src: agent
touches:
  - bun.lock
  - package.json
  - src/app/pages/student/student-game-room-page.tsx
---

## Decided
The project owner asked whether to split games into their own source; after weighing it they chose to build the climbing game inside the LMS. The engine part has no React or LMS imports and talks through one small start function, so it can move out later. Questions, HUD and buttons stay React on top of the canvas.
Why: game routes are already lazy (Phaser is ~346 KB gzip and only players download it), login, rooms, the shared socket and 13 question types are reused. Split it out when there are 3-4 games or a separate game team.
Art is rendered in Blender, never flat SVG: the owner rejected the flat version as ugly.

## Tried and ruled out
- Separate repo: needs a login hand-off and a rewrite of the question inputs.
- Phaser arcade physics: own movement rules instead, so jump height does not depend on frame rate and can be tested without a browser.

## Watch out
- A hidden browser pane throttles animation to about 1 frame per second; the fps shown there says nothing about the game.
- Rendering many Blender frames in one run crashed the 4 GB GPU; render in smaller groups.
- The trial route is dev-only, so production builds do not contain Phaser yet.

In the code: `src/features/games/climb/engine/start-climb.ts` (`startClimb`, the only entry), `src/features/games/climb/engine/climb-physics.ts` (`stepClimber`), `src/app/pages/student/student-game-room-page.tsx`, art scripts in `scripts/game-art/climb/sprites.py`, trial at /student/games/climb.
