---
title: 3D models on the student site cannot use compressed geometry or blob fetches because of the production security policy
author: Vuong
date: 2026-12-25
branch: feat/pet-3d-live
id: l-a6e9e6b8
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-pet/pet-stage-3d.ts
  - deploy/nginx/security-headers.conf
  - src/features/elearning/student-pet/quiz-pet-reactions.ts
  - src/features/elearning/student-pet/components/pet-gate.tsx
  - src/features/elearning/student-pet/components/pet-care.tsx
  - src/features/elearning/student-pet/pet-talk.ts
  - src/features/elearning/student-pet/components/pet-preview-dialog.tsx
---

## Decided
PET models are shipped as plain glb (no meshopt, no Draco) and their textures are loaded through an img element.
Owner, 25/12/2026: the floating PET has no round frame, is sized to the screen, plays gestures, talks, begs when hungry and runs around by itself. What the old pop-up panel showed (status, feeding, level, recent) is the shop shelf PET cua toi. A tap makes the PET answer and opens a three-item menu. Shop items and collection species open up close on the live 3D PET with gesture and level switches.

## Tried and ruled out
- meshopt-compressed glb (3x smaller): the decoder is WebAssembly, and the production CSP has script-src 'self' without wasm-unsafe-eval, so it cannot run. Loosening the CSP is the owner's decision, not a code change.
- GLTFLoader's default ImageBitmapLoader: it calls fetch on a blob: URL, and connect-src has no blob:. img-src does allow blob:.
- Reminding about due work by rarity (common never, rare once, epic twice a day): dropped, every PET now talks about due work.
- A separate closet shelf and item collection: folded into the wearables shelf.

## Watch out
- Dev has no CSP, so both problems only show on production.
- One WebGL renderer is shared by every PET on the page (browsers cap contexts); lists of many PETs use still images.

In the code: src/features/elearning/student-pet/pet-stage-3d.ts, deploy/nginx/security-headers.conf, repack with gltfpack -kn -km (no -cc), files in public/pets3d.
- The quiz PET's lines between answers must never tell whether an answer is right (test mode shows them too): `watchAct` in `src/features/elearning/student-pet/quiz-pet-reactions.ts`.
- The roam switch is read from storage on each render of the floating PET, because the switch now lives on the shop page.

In the code: `src/features/elearning/student-pet/components/pet-gate.tsx`, `src/features/elearning/student-pet/components/pet-care.tsx`, `src/features/elearning/student-pet/pet-talk.ts`, `src/features/elearning/student-pet/components/pet-preview-dialog.tsx`.
