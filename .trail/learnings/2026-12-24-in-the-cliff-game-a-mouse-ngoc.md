---
title: "In the cliff game a mouse button sends its own side's hand out while the other hand holds"
author: Ngoc
date: 2026-12-24
branch: dev
cost: { minutes: 1, tokens: 4071 }
id: l-1c6d0127
scope: repo
status: active
src: agent
touches:
  - src/features/games/swing/engine/swing-controls.ts
  - src/features/games/swing/ui/swing-hud.tsx
---

Decided: on 24 December 2026 the owner said that pressing the left mouse button must send the left hand out while the right hand holds, and the other way round. So in SwingControls the left button and key A set input.right (that hand holds), and the right button and key D set input.left. Why: a press is read as 'move this hand', not 'grip with this hand'. The design spec of 17 December (left button = left hand grips) no longer holds. Thumbs on a phone were not changed: a finger still holds the rock it touches.
