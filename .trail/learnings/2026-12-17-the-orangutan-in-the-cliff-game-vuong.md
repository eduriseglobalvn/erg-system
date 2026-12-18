---
title: "The orangutan in the cliff game is drawn from loose parts: a head that turns round, limbs behind the back, feet that step on the rock"
author: Vuong
date: 2026-12-17
branch: claude/climb-video-game-f65136
cost: { minutes: 81, tokens: 398252 }
id: l-2d0768fc
scope: repo
status: active
src: agent
touches:
  - docs/superpowers/plans/2026-12-17-swing-game.md
  - docs/superpowers/specs/2026-12-17-swing-game-design.md
  - scripts/game-art/swing/map.json
  - scripts/game-art/swing/orang.py
  - scripts/game-art/swing/pack.py
  - scripts/game-art/swing/parts.py
  - scripts/game-art/swing/scene.py
  - scripts/game-art/swing/world.py
  - src/app/pages/student/student-game-room-page.tsx
  - src/features/games/swing/assets/arm-l-grip.webp
---

## Decided
On 17 December 2026 the owner asked for a prettier and smoother orangutan. It is a young one with a round head, big eyes, a light muzzle and soft orange fur, and the player should see its face most of the time although it climbs with its back to us.
The head is its own picture in nine turns that fade into each other while it turns; at rest it always stands on one whole picture, because two half-visible faces look blurred.
Arms and legs are drawn behind the back, since the hands reach for a wall that lies beyond the body.
What is drawn lies between the last two steps of the physics, so motion is even on screens of any speed.

## Tried and ruled out
- Head and trunk in one picture with three turns: the head jumped from one to the next and from behind no face was visible.
- Arms in front of the back: a hand near the shoulder ended up lying on the back.
- Letting the shoulder end of an arm run on straight: it stuck out on the other side like a big ear. It has to bend into the body.
- Coarse, wild fur: at game size it reads as noise. Many thin hairs that lie flat look soft.

## Watch out
- A limb that folds too tightly tears the picture at the elbow; close hands make the limb shorter instead, as if it pointed into the picture.

In the code: `src/features/games/swing/engine/orang-view.ts`, `swing-scene.ts` (between), `scripts/game-art/swing/orang.py`, `parts.py`, `pack.py person`.
