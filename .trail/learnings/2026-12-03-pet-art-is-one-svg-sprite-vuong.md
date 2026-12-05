---
title: "PET art is one SVG sprite file kept out of TypeScript, built from the approved design boards"
author: Vuong
date: 2026-12-03
branch: feat/student-pet
id: l-58a3d9e3
scope: repo
status: active
src: agent
touches:
  - contracts/backend/schema.graphqls
  - contracts/backend/schema.graphqls.lock.json
  - src/features/elearning/student-dashboard/components/student-dashboard-workspace-runtime.tsx
  - src/features/elearning/student-dashboard/hooks/use-student-push-refresh.ts
  - src/features/elearning/student-tier/tier-format.ts
  - src/features/lcms/quiz/player/player-shell-runtime/use-player-actions.ts
  - src/features/lcms/quiz/player/player-shell-runtime/use-player-sync-effects.ts
  - src/lib/api/generated/graphql.ts
---

## Decided
- The 12 species x 6 stages, the egg and the owl live as <symbol>s in one raw .svg sprite imported with ?raw and injected once by the PET widget; figures are <svg><use href="#pet-<species>-<stage>"/></svg>.
- Kept as .svg, not TS/TSX: the design-token baseline only scans .ts/.tsx, and illustration colours are art, not UI tokens. Putting them in TS would blow the hex baseline.
- All ids and animation classes are prefixed "pet-" so the document-wide sprite cannot collide with other SVG ids or CSS.
- The PET widget is lazy-loaded so the ~47 KB sprite stays out of the dashboard chunk.

## Watch out
- Design boards reuse ids (shell, spark) with different drawings per board; the generator suffixes the later ones (pet-shell-dog, ...). Regenerate rather than hand-edit.
- Stage symbols keep the board's 1200x150 line coordinates; each symbol's viewBox crops its 200px cell.

In the code: src/features/elearning/student-pet/art/pet-sprite.svg, components/pet-art.tsx (PetSprite, PetFigure). Generator script was a one-off Node script over the artifact's PetLines*/PetStages boards.
