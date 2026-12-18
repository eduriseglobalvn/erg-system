---
title: Every seam column of the endless cliff needs its own climbable ladder
author: Vuong
date: 2026-12-17
branch: claude/climb-video-game-f65136
cost: { minutes: 74, tokens: 1653073 }
id: l-1c906ad2
scope: repo
status: active
src: agent
touches:
  - scripts/game-art/swing/chunks/easy-1.json
  - scripts/game-art/swing/chunks/easy-2.json
  - scripts/game-art/swing/chunks/hard-1.json
  - scripts/game-art/swing/chunks/hard-2.json
  - scripts/game-art/swing/chunks/medium-1.json
  - scripts/game-art/swing/chunks/medium-2.json
  - scripts/game-art/swing/chunks/medium-3.json
  - scripts/game-art/swing/pack.py
  - src/features/games/swing/assets/chunk-0.webp
---

## Decided
Each chunk of the endless swing cliff shares three seam grips at x 500/1200/1900 (h 48 and 1552). The route test checks each seam column on its own: from every bottom seam grip there must be a ladder of grips to every top seam grip region, not just one route through the chunk.

## Tried and ruled out
Checking one route per chunk passed, but two chunks stacked could leave the climber at a seam grip whose column had no way up in the next chunk (easy-1, hard-1, hard-2 had to be regenerated).

## Watch out
New chunk JSONs must pass swing-route.test.ts for all three columns before rendering; the render (Blender, scripts/game-art/swing/world.py) adds the seam grips itself.

In the code: src/features/games/swing/engine/swing-route.test.ts, scripts/game-art/swing/chunks/*.json
