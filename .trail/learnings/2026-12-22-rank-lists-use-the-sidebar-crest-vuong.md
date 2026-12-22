---
title: Rank lists use the sidebar crest art as avatar frame and keep the no-frame choice
author: Vuong
date: 2026-12-22
branch: feat/rank-emerald-frames
id: l-9c7d0490
scope: repo
status: active
src: agent
touches:
  - contracts/backend/schema.graphqls
  - contracts/backend/schema.graphqls.lock.json
  - src/components/erg-mui/erg-tier-crest.tsx
  - src/components/erg-mui/erg-tier.test.tsx
  - src/components/erg-mui/erg-tier.tsx
  - src/domain/student-tier/tiers.ts
  - src/features/elearning/class-leaderboard/api/class-leaderboard.graphql
  - src/features/elearning/class-leaderboard/class-rank-model.test.ts
  - src/features/elearning/class-leaderboard/class-rank-model.ts
  - src/features/elearning/class-leaderboard/components/class-full-board-rows.tsx
---

## Decided
- Rank screens frame avatars with `ErgRankRing` (the v5 `crest-*.webp` art, sidebar geometry without the banner), not the CSS `ErgTierFrame`: the user asked for the frames students see in the sidebar. `ErgTierFrame` stays only on the 26px mobile dock, where the art (2.1x the avatar) does not fit.
- No client fallback from `frameKey` to `tierKey`: the server already resolves it and null means the student chose no frame. Only teacher class ranks and frame-less data use the tier.

## Watch out
- The `grandmaster` GraphQL field must be deployed in erg-spring before this frontend, or the rank queries fail.
- In the code: `src/components/erg-mui/erg-tier-crest.tsx`, `emblemOf` in `src/features/elearning/student-tier/tier-format.ts`.
