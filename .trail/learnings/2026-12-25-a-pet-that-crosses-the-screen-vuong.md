---
title: "A PET that crosses the screen turns sideways, and a species event acts when the egg is bought"
author: Vuong
date: 2026-12-25
branch: fix/species-event-wording
id: l-174a7cc1
scope: repo
status: active
src: agent
touches:
  - contracts/backend/schema.graphqls
  - contracts/backend/schema.graphqls.lock.json
  - src/features/elearning/class-leaderboard/components/rank-season-settings.tsx
  - src/features/elearning/student-pet/components/pet-art.tsx
  - src/features/elearning/student-pet/components/pet-gate.tsx
  - src/features/elearning/student-pet/pet-stage-3d.ts
  - src/features/elearning/student-pet/use-pet-roam.test.ts
  - src/features/elearning/student-pet/use-pet-roam.ts
  - src/features/elearning/student-tier/components/student-game-banner.test.ts
  - src/features/elearning/student-tier/components/student-game-banner.tsx
---

## Decided
- Owner, 25/12/2026: the PET running around the page looked bad; the sea-battle game's run is the model. The body turns 60 degrees to the way it runs, the run plays one cycle in 0.46 s, it goes mostly sideways, and its speed follows its size.
- An egg's species is drawn when it is bought or given, so a species event helps all 18 species; the student still learns it only at the hatch.
## Tried and ruled out
- Mirroring the front view with a hop on top: it slides sideways while looking at the student.
- Weighing the species at the hatch: element and rarity are already fixed then, which leaves one species for ten of the eighteen, so the event did nothing while its banner promised more.
## Watch out
In the code: `turn` in pet-stage-3d (SIDE_TURN, RUN_CYCLE_S), use-pet-roam; backend PetEngine.egg and student_pet_egg.species (V255). The weekly egg holds one fixed species and no event moves it.
