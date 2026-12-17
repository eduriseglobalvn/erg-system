---
title: "The climber of the cliff game is our own Sun Wukong, dressed, with scarf, tail and feathers that fly after him"
author: Vuong
date: 2026-12-17
branch: claude/climb-video-game-f65136
cost: { minutes: 30, tokens: 119078 }
id: l-96ccd233
scope: repo
status: active
src: agent
touches:
  - scripts/game-art/swing/pack.py
  - scripts/game-art/swing/parts.py
  - src/features/games/swing/assets/arm-l-grip.webp
  - src/features/games/swing/assets/arm-l-half.webp
  - src/features/games/swing/assets/arm-l-open.webp
  - src/features/games/swing/assets/arm-r-grip.webp
  - src/features/games/swing/assets/arm-r-half.webp
  - src/features/games/swing/assets/arm-r-open.webp
  - src/features/games/swing/assets/head-0.webp
---

## Decided
On 17 December 2026 the owner found the limbs of the bare orangutan ugly and allowed Sun Wukong. He comes from Journey to the West, which belongs to everybody; the look is our own and copies no film or game.
Sleeves, trousers, bracers and boots give the limbs a shape. Bare furry limbs read as tubes, and bare feet as a second pair of hands.
Pictures in the design are now taken from the game itself, so design and game cannot look different.

## Tried and ruled out
- Scarf and tail as a chain of points with gravity: it whips, tangles and gets kinks. Now every link only turns towards a direction, the far ones later, which always gives one soft curve.

## Watch out
- The graphics card often crashes on the strips that fly; render those on the processor.

In the code: `src/features/games/swing/engine/streamer.ts`, `wukong-view.ts`, `scripts/game-art/swing/wukong.py`, `parts.py` (`CPU=1`).
