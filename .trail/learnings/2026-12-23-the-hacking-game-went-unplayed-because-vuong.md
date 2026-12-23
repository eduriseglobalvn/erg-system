---
title: "The hacking game went unplayed because its remake was never merged: the screen asked for rules the server had dropped"
author: Vuong
date: 2026-12-23
branch: feat/hack-fast-loop
id: l-f4ec43ce
scope: repo
status: active
src: agent
touches:
  - src/features/games/hack/screens/play-screen.tsx
  - src/features/games/hack/stage/hack-stage.ts
---

## Decided
The student screen of the hacking game runs the box loop again (right answer, open one of three machines, hack a classmate by guessing a password). From 18/12 to 24/12 dev and main still showed the rejected firewall rules, because the remake branch claude/hack-remake-a75347 was never merged while the server had already dropped those rules: students sat on a waiting screen and lost interest.

## Tried and ruled out
Keeping the firewall rules as a second mode for teachers: the server has no code for them any more and the owner rejected them on 18/12.

## Watch out
When a game changes its rules, the frontend and backend branches must reach dev together. Check that the message names the frontend sends match the cases in GameRoomManager before merging either side.

In the code: src/features/games/hack/screens/play-screen.tsx, src/features/games/hack/stage/hack-stage.ts (SVG, no canvas), backend GameRoomManager message cases.
