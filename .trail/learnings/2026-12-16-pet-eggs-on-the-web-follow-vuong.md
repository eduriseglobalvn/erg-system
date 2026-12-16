---
title: "PET eggs on the web follow the design board: hatch by correct answers, bought eggs live on the shop's egg shelf"
author: Vuong
date: 2026-12-16
branch: feat/pet-eggs
id: l-f58d2ef8
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-pet/pet-model.ts
  - src/features/elearning/student-pet/components/pet-gate.tsx
---

## Decided
- Owner, 16/12/2026 ("Làm theo thiết kế"): the hatch rule of PET round 1 (10 steps, one per assignment above 80%) is gone. Eggs hatch after 30/45/60/100 correct answers by rarity, as the shop and egg boards say. The rest of the round 1 decisions (art in the repo, growth, stage names) still stand.
- The design artifact's Shop and Eggs boards win over the older "PET v2" boards where they contradict each other, because the owner picked them.
- The check for an unopened assignment lives inside the PET component, not in the dashboard, because the dashboard runtime file is capped at 400 lines by a policy test.

## Tried and ruled out
- One art file per species inside an egg: the species stays secret until the hatch, so eggs are drawn by element and rarity only.

## Watch out
- Only the element and rarity pairs that a species really has got art (14 of 24). A new species with a new pair needs its egg rendered first.
- The very first egg has no rarity and keeps its own art; do not send it through the element and rarity path.

In the code: EGG_NEED, EGG_ODDS, EGG_OFFERS, takeReminder in pet-model.ts; art in public/pets/egg/<element>_<rarity>/.
