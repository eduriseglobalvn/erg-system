---
title: Feature-only design tokens go in their own themes file because the app shell chunk is at its size budget
author: Vuong
date: 2026-12-14
branch: feat/student-game-shop
id: l-91e7d4a0
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-pet/components/pet-shop-dialogs.tsx
  - src/features/elearning/student-pet/components/pet-shop-hero.tsx
  - src/features/elearning/student-pet/components/pet-shop-shelves.tsx
  - src/themes/erg-enterprise-tokens.ts
  - scripts/check-bundle-budget.mjs
  - ".github/workflows/frontend-performance-budget.yml"
---

## Decided
- erg-enterprise-tokens is imported by the app shell, so everything in it ships in the `shell` chunk for every user. That chunk sits within ~1KB of its CI budget. Tokens used by one lazy feature (here the PET game-shop palette with long gradient strings) go in their own file under src/themes/, imported only by that feature, so they land in its lazy chunk.

## Tried and ruled out
- Adding a `shop` group to erg-enterprise-tokens: the bundle-budget CI check failed with shell +0.6KB over. Moving the same group out brought shell from 277.9KB to 276.7KB of 277.3KB.

## Watch out
- `bun run verify` and the tests do not catch this; only `bun run build && bun run budget:check` (CI job bundle-budget) does.

In the code: src/themes/erg-pet-shop-tokens.ts (ergPetShopTokens), scripts/check-bundle-budget.mjs, .github/workflows/frontend-performance-budget.yml.
