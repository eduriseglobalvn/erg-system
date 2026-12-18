---
title: The monkey cliff game never uses the word đu in anything players see
author: Vuong
date: 2026-12-18
branch: claude/climb-video-game-f65136
cost: { minutes: 99, tokens: 3329274 }
id: l-6a012ec5
scope: repo
status: active
src: agent
touches:
  - docs/superpowers/plans/2026-12-17-swing-game.md
  - docs/superpowers/plans/2026-12-17-swing-infinite-map.md
  - docs/superpowers/plans/2026-12-17-swing-room-teacher.md
  - docs/superpowers/specs/2026-12-17-swing-game-design.md
  - docs/superpowers/specs/2026-12-17-swing-infinite-map-design.md
  - docs/superpowers/specs/2026-12-17-swing-room-teacher-design.md
  - scripts/game-art/swing/logo.py
  - src/features/games/assets/logos/swing.webp
  - src/features/games/swing/student/swing-room.tsx
  - src/features/games/swing/student/swing-screens.tsx
---

## Decided
The monkey cliff game (code name swing) is called "Vượt vách". The owner said the word "đu" is sensitive in Vietnamese, so no player-facing text uses it: the momentum control is "Lấy đà", movement is "leo"/"vượt".

## Watch out
The code name `swing` and type SWING stay (not shown to users). New copy, logos and artifact boards must not say "Đu".

In the code: src/features/games/teacher/game-catalog.ts, swing/student/swing-screens.tsx, scripts/game-art/swing/logo.py (default text VƯỢT VÁCH).
