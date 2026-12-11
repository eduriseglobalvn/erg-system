---
title: "PET clothes are scaled around the feet of the frame, not its centre"
author: Vuong
date: 2026-12-11
branch: feat/pet-wallet-shop
id: l-68792027
scope: repo
status: active
src: agent
touches:
  - contracts/backend/schema.graphqls
  - contracts/backend/schema.graphqls.lock.json
  - src/features/elearning/student-pet/components/pet-art.tsx
  - src/features/elearning/student-pet/components/pet-gate.tsx
  - src/features/elearning/student-pet/components/pet-panel.tsx
  - src/features/elearning/student-pet/components/quiz-pet.tsx
  - src/features/elearning/student-pet/pet-model.test.ts
  - src/features/elearning/student-pet/pet-model.ts
  - src/lib/api/generated/graphql.ts
---

## Decided
- A worn item is the same square frame as the PET (same stage and motion) drawn on top. It was rendered on the common owl; other species need it scaled by the pipeline's wear-scale table, around the ground point of the frame (50% across, 88% down).
- The shop is a dialog opened from the PET panel ("Cửa hàng"), not a page with a menu entry: no route or permission row needed. Owned clothes are put on and taken off in the same tab, so there is no separate "Tủ đồ" tab.

## Tried and ruled out
- Scaling around the frame's centre (what the render notes said): on composites of cửu vĩ, rồng lửa, bạch hổ, kỳ lân at stage 6 the glasses sat on the forehead and the scarf across the face. Around the feet they land on the eyes and neck.

## Watch out
- Checked on still composites only, not in a browser and not on an iPhone 7; each worn layer is its own animated WebP and may start a few frames off the PET.

In the code: PetFigure (WEAR_ORIGIN), pet-model.ts (SHOP_ITEMS, WEAR_SCALE), pet-shop-dialog.tsx, public/pets/wear.
