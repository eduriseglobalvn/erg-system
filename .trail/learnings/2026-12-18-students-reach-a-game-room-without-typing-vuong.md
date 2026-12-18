---
title: "Students reach a game room without typing the code: open-room button, join link and QR are back"
author: Vuong
date: 2026-12-18
branch: fix/climb-feedback
id: l-6c41e0a9
scope: repo
status: active
src: agent
---

## Decided
After the first real class on Leo núi (18/12/2026) the owner asked for a join link and a QR code on the teacher's climb lobby, and for the room a teacher is hosting to show up on the student's games page and in the student menu. This replaces the 21/11/2026 decision "no QR on any game screen" (learning l-17d1013f): typing the code was the slow part with a whole class.

A game is only playable while a teacher hosts a room: the games page shows nothing to play otherwise.

The open room is found by posting an empty code to the join endpoint, not by a new endpoint, so the OpenAPI contract and its export did not have to change under time pressure.

## Tried and ruled out
A new REST endpoint for "rooms open for my class": needs the OpenAPI snapshot regenerated and the student API allowlists updated; kept for later if the list must show several rooms.

## Watch out
The old backend counts an empty code as a wrong attempt (five lock the code field for a minute), so the backend must be deployed before a web build that polls it.

The climb fall round is throttled (ROUND.fallEvery, 40 s of climbing) because students answered more than they climbed; the number is Claude's, free to tune.

In the code: features/games/game-api.ts (fetchOpenGameRoom), hack/hack-join.tsx, climb/teacher/host-lobby.tsx, backend GameSourceService.openRoom.
