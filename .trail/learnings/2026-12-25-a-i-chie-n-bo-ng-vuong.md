---
title: "Đại Chiến Bóng Nước: water-balloon maze game, water theme chosen by the owner"
author: Vuong
date: 2026-12-25
branch: feat/pop-maze
id: l-9c2d241a
scope: repo
status: active
src: agent
touches:
  - scripts/design-token-baseline.json
  - src/app/pages/student/student-game-room-page.tsx
  - src/app/pages/teacher/teacher-game-room-page.tsx
  - src/features/elearning/student-pet/pet-stage-3d.ts
  - src/features/games/climb/student/climb-hero.tsx
  - src/features/games/game-types.ts
  - src/features/games/teacher/game-catalog.ts
  - src/features/games/teacher/settings-step.tsx
  - src/features/games/ui/game-screens.tsx
  - src/features/games/use-game-socket.ts
---

decided: The maze game (type POP) is a water game: water balloons burst in a cross, a caught player sits in a bubble on their square, crates drop power items, four own maps (beach, ice, forest, stone village) change by round. The owner rejected a first popcorn re-theme: a reference game means the same theme and feel, only names, maps, characters and art must be ERG's own.
ruled out: url(${svgImport}) without quotes for a backdrop. Vite inlines a small SVG as a data URI with single quotes, the CSS breaks and the screen is plain grey; write url("${x}").
ruled out: running node scripts/check-design-token-baseline.mjs --update for new canvas art colours. It also lowers the baseline of unrelated files; add only your own files' entries by hand.
watch out: a three.js Sprite at floor level leans back into the block behind it from a tilted camera and loses its head; move it nearer the camera along its own line of sight (not the camera axis, which shifts it off its square near the corners).
watch out: headless Chromium with swiftshader stalls a WebGL page for tens of seconds; self-play checks need --use-angle=d3d11 --enable-gpu.
watch out: the design-token gate counts hex colours in .ts files too, not only .tsx.
