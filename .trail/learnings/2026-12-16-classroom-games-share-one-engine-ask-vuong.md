---
title: "Classroom games share one engine, ask questions with the homework screen, and the teacher sets mode and time"
author: Vuong
date: 2026-12-16
branch: claude/game
id: l-219fddd9
scope: repo
status: active
src: agent
touches:
  - src/features/games/climb/engine/climb-scene.ts
  - src/features/games/climb/engine/climb-rope.ts
  - src/features/games/climb/student/climb-match.tsx
  - src/features/games/teacher/create-room-page.tsx
  - src/features/games/game-api.ts
---

## Decided
The owner's rules: the teacher picks solo, pair or team when opening the room, and the server puts students together at random; pair and team grow out of the solo rules. The teacher sets how long the game lasts, and when time is up both sides see the top five. A map ends at 100 m and the next map begins.
A group of five is a team of five where everyone climbs alone and the team scores its average height. Only pairs are roped, because one rope for five students would leave four waiting for the slowest.
The owner asked that one backend serve every later game instead of a table and an engine per game. So a game is a small definition file plus shared room code, and each game lists the question kinds it can show. The teacher's list then counts only the questions that game can really play.
Questions in a game are drawn by the same component as homework, so a student sees one look and one way of answering, and a new question kind reaches games without extra work.
Height counts only once the climber has landed, because the top of a jump or a catapult shot would otherwise win the race.

## Tried and ruled out
- The rope holding a teammate's live position: the rope is tied to the ledge they last stood on, so slow networks do not make it jerk.
- Putting a fallen climber back on cracked ice: it broke under them again and cost another heart.
- Letting ERG Hack take the true-or-false table kind: its small card cannot show the table, so its definition leaves that kind out.

## Watch out
- Hotspot areas are fractions of the picture from 0 to 1, not pixels; sample data in pixels marks every answer wrong.
- A player who reconnects needs their own rank in the room state even when outside the top five, or the screen crashes.

In the code: game definitions are `src/main/resources/games/*.json` in the backend (`questionKinds`), `fetchGameSources` with `gameType`, `QuestionRenderer`, `climb-rope.ts`.
