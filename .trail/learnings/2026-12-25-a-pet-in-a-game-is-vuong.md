---
title: "A PET in a game is its 3D model drawn once into the default character's frames, never a live 3D model in the game"
author: Vuong
date: 2026-12-25
branch: docs/climb-pet-learning
id: l-e02f4e6e
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-pet/pet-stage-3d.ts
  - src/features/games/climb/engine/climb-pet.ts
  - src/features/games/climb/student/climb-hero.tsx
---

## Decided
A student's PET replaces the knight of the climbing game by looks only. When the round opens, the PET's 3D model is drawn once into a sheet laid out frame for frame like the knight's sheet (26 frames: run, idle, jump), with the same frame size and foot point. The game then swaps the sheet under the sprite, so every rule, the hit body and the per-frame cost stay exactly the knight's. No new art is needed: every PET model already has run, idle and jump clips.

The choice is made on the waiting screen (knight, the PET in care, the resting PET) and kept in the browser. Roped mates learn it from the position message.

## Tried and ruled out
- A live 3D model inside the game stage: a skinned model per climber every frame is too much for the 4 GB school machines, and the stage draws flat pictures only.
- The PET's still poster as the climber: one picture, no run or jump, looks stiff next to the knight.
- Redrawing PETs with Tripo for the game: not needed, the existing models carry the motions.

## Watch out
- The server does not check that the student owns the chosen PET; an edited browser storage shows any PET. Fine while a PET gives no advantage; check on the game server before it ever does.
- The model file is 2.5 to 3.8 MB, fetched once per chosen PET.
- The secret scan in CI flags a test constant named KEY holding a storage key name; name it something else.
- Baking in a dev server reloads the page the first time (new dependencies), so a first headless run shows the knight.

In the code:
- src/features/elearning/student-pet/pet-stage-3d.ts: bakePetSheet
- src/features/games/climb/engine/climb-pet.ts: PET_SHOTS, wearPet, readPetLook
- src/features/games/climb/student/climb-hero.tsx, chosen-pet.ts
- src/features/games/stage.ts: View.setTexture keeps the frame of a sheet; Stage.paint takes a frame size
