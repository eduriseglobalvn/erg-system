---
title: The climbing game is drawn with three.js now; Phaser stays only for the hacking and cliff-swinging games
author: Vuong
date: 2026-12-23
branch: feat/climb-three
id: l-09b91401
scope: repo
status: active
src: agent
touches:
  - bun.lock
  - package.json
  - src/features/games/climb/engine/climb-knight.ts
  - src/features/games/climb/engine/climb-mate.ts
  - src/features/games/climb/engine/climb-scene-rounds.test.ts
  - src/features/games/climb/engine/climb-scene.ts
  - src/features/games/climb/engine/start-climb.ts
---

## Decided
The owner asked on 2026-12-24 to redo the climbing game in three.js and make it prettier and sharper. Only the drawing changed: the movement rules, hazards, rounds and rope stay as they were, with their tests. The game is still a flat side view; the 3D is used for depth: the scenery stands far behind the climb, the dust floats in front of and behind it, shafts of light hang in between, and the camera steps aside with the climber so those layers slide apart.
Why three.js and not a rewrite of the rules: the rules are tested and in use in class, and the art is 23 maps of flat pictures rendered in Blender.
Sharper: the picture is drawn at up to 2560 pixels across (the art has 1.5 pixels per game pixel), where Phaser was capped at 1920. A machine that needs more than 24 ms a frame draws fewer pixels from then on and never goes back up.

## Tried and ruled out
- Additive glow on beams, bolts and other hazards: on bright maps (snow, cloud) they wash out to white and the hazard is harder to see. Only hearts and light shafts glow.
- Real bloom or other post-processing: too costly for school desktops with 4 GB RAM and integrated graphics.
- Removing Phaser from the project: the hacking game's firewall field and the cliff-swinging game still use it.

## Watch out
- Pictures are uploaded with their alpha multiplied in, so a picture's alpha has to be folded into its colour (see `View.sync`); three's own `premultipliedAlpha` flag would multiply twice and darken the edges.
- A copy of a texture (a frame of a sheet, a repeated strip) needs `needsUpdate = true` or it is drawn empty.
- Everything keeps its place and size when seen from straight ahead, whatever its depth: `View.z` only shows when the camera leans. Things the player can touch stay at depth 0.
- The Browser pane throttles a hidden tab to about one frame a second; play it in headless Chromium instead.

In the code: `src/features/games/climb/engine/climb-stage.ts` (`Stage`, `View`, `Dots`, `Emitter`), `climb-scene.ts` (`open`, `LEAN`, `BACKDROP`, `DUST`, `SHAFTS`), `start-climb.ts`.
