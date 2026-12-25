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
---

## Decided
PET models are shipped as plain glb (no meshopt, no Draco) and their textures are loaded through an img element.

## Tried and ruled out
- meshopt-compressed glb (3x smaller): the decoder is WebAssembly, and the production CSP has script-src 'self' without wasm-unsafe-eval, so it cannot run. Loosening the CSP is the owner's decision, not a code change.
- GLTFLoader's default ImageBitmapLoader: it calls fetch on a blob: URL, and connect-src has no blob:. img-src does allow blob:.

## Watch out
- Dev has no CSP, so both problems only show on production.
- One WebGL renderer is shared by every PET on the page (browsers cap contexts); lists of many PETs use still images.

In the code: src/features/elearning/student-pet/pet-stage-3d.ts, deploy/nginx/security-headers.conf, repack with gltfpack -kn -km (no -cc), files in public/pets3d.
