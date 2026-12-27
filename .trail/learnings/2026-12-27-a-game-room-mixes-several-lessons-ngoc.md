---
title: "A game room mixes several lessons, and the list follows the class's Module on the server"
author: Ngoc
date: 2026-12-27
branch: feat/game-multi-lesson
cost: { minutes: 1, tokens: 2279 }
id: l-a3713a51
scope: repo
status: active
src: agent
touches:
  - src/features/games/teacher/create-room-page.tsx
  - src/features/games/teacher/room-settings.ts
---

## Decided
Issue 495 (27/12/2026): a teacher picks game, then lessons, then settings, all inside the game flow; the class comes from the switcher at the top of the games page, with no second class picker (owner); the owner refused jumping to the exercise bank. GET /games/sources?classId lists only quizzes whose (subject, Module) the class is allocated, filtered in the backend (GameSourceService). A class with no Module set sees every quiz, like self-practice does.

## Watch out
game_room.quiz_version_id is only the first lesson; every lesson of a room is in game_room_quiz, so anything asking "which rooms used this quiz" must join that table. The backend must deploy before the frontend: an older backend plays only the first lesson.
Question ids repeat across quizzes (10 shared ids across 3 real IC3 lessons), so the room renames a colliding id to `id~1`; game_answer must keep the published id plus quiz_version_id, never the room's id.
Flyway versions must be gap-free (FlywayMigrationAppendOnlyContractTest), so this takes V259 and V260; unmerged feat/501-teaching-sheet-fields also uses V259, and whichever merges second renumbers.
Open rooms survive a backend restart: GameSnapshotStore keeps them as JSON in Redis. A new Room or Question field is therefore null or empty on a room opened before the deploy, and GameResultWriter must cope or that game's result is lost.
