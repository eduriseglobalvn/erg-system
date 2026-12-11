---
title: PET round 1 swaps the flat art for 18 animated 3D species and changes the hatch and growth rules in place
author: Vuong
date: 2026-12-10
branch: fix/homework-prod-issues
cost: { minutes: 1, tokens: 1847 }
id: l-5e5d7502
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-pet/pet-model.ts
  - src/features/elearning/student-pet/components/pet-art.tsx
---

## Decided
- Owner, 11/12/2026: round 1 of the new PET is not a new system. The live PET v2 (already on main and staging) is edited in place: same tables, same GraphQL schema, new art and new rules.
- Hatch: a common egg's bar has 10 steps; each handed-in assignment scoring above 80% fills one step. Rarer eggs get longer bars once the egg shop exists.
- Growth: each hand-in adds EXP = score out of 10 times 2; stage thresholds 0/200/600/1400/2800/5000 (thresholds are the agent's proposal, accepted by the owner).
- Stage names: Mới nở, Nhí, Nhỡ, Thiếu niên, Trưởng thành, Hoàn chỉnh (avoids "Huyền thoại" clashing with the S rarity).
- Owner, later on 11/12/2026: a hatched egg lets the student pick any of the 18 species, because without a shop there is no other way to get the rarer 14 (the first cut allowed only cu, meo, tho, shiba). A PET that already has a species keeps it.
- Existing pets: 10 old species map to a new one (owl→cu, cat→meo, rabbit→tho, dog→shiba, fox→caotuyet, panda→gautrucdo, deer→huou, tiger→hotrang, lion→sutu, dragon→ronglua); the other 10 lose the species only and the student picks again. Name, seeds and stage are kept.
- Seeds, fullness, sadness, leaving after 3 hungry days and the stage LP bonus stay as they are.
- The ~270 MB of animated WebP goes into the frontend repo under public/pets, out of the PWA precache.

## Tried and ruled out
- Hatching at 30 correct answers (the shop boards' rule): the owner replaced it with the 10-step bar per assignment above 80%.
- Growing from food EXP bought with coins (shop boards): no coins or shop in round 1.
- Counting only the score increase when a practice assignment is redone: the PET ledger reads StudentRankService.FACTS, which keeps only the first submitted attempt per assignment, so redo gains need a new ledger. Deferred to the coin-wallet round. This is the agent's call, pending owner review.
- Serving images from a static server folder or the backend file store: owner chose the repo to stay on the existing deploy path.
- A second PET system beside the live one: doubles code and migrates data twice.

## Watch out
- The renders do not centre their subject (headroom for jumps, shadow to the right): the figure component shifts the egg by -4%/-10% and a PET by -5%/-12%. Re-measure the opaque box if the art is re-rendered with another framing.
- The design artifact holds two rule sets that contradict each other: the "PET v2" boards match the live code; the Shop/Eggs/Dex boards do not. Ask before taking numbers from either.
- Streak days no longer add warmth or EXP, and a missed assignment no longer cools the egg; both are the agent's reading of the new rule, pending owner review.
- The image source folder is a temp scratchpad; egg elements and clothing layers are not in the repo yet.

In the code: design at docs/superpowers/specs/2026-12-11-pet-3d-art-and-rules-design.md; backend PetEngine (HATCH, STAGE_FROM, SPECIES) in erg-spring elearning/internal/engagement; frontend src/features/elearning/student-pet/.
