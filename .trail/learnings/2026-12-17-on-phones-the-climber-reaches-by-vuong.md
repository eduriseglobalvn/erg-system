---
title: "On phones the climber reaches by touching the rock, not by dragging the thumb"
author: Vuong
date: 2026-12-17
branch: claude/climb-video-game-f65136
cost: { minutes: 1, tokens: 1129 }
id: l-2a3cc70a
scope: repo
status: active
src: agent
---

## Decided
On phones the player keeps one finger on the held hand and touches the next rock with the other finger; the free hand goes there. Thumb-drag aiming was dropped because the owner found it extremely hard to play on a phone.

## Watch out
- Pin the touched point in world space once, because the camera keeps rising and a screen point drifts about 100 units before the hand arrives.
- With a tapped aim the free hand only grabs near the touched rock (or after stopping short for 0.6 s), otherwise it grabs the first grip it passes on the way.

In the code: swing-controls.ts (pinned aim), swing-scene.ts aim(), swing-physics.ts TAP.
