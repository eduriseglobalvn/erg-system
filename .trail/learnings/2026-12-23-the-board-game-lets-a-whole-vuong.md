---
title: "The board game lets a whole table roll at once, and the browsers of a table keep track of who owns which plot"
author: Vuong
date: 2026-12-23
branch: feat/board-game-3d
id: l-1267ad31
scope: repo
status: active
src: agent
touches:
  - src/features/games/town/engine/town-rules.ts
  - src/features/games/town/student/town-match.tsx
  - src/features/games/town/engine/town-season.ts
---

## Decided
- Phố Tri Thức has no turns. Tables of 3-5 students share one board and everyone rolls at the same time. With turns, 39 of 40 students would sit waiting; this way the whole class keeps answering questions, and rent still goes to real classmates.
- The server got no new engine, table or migration. It deals and grades questions and keeps each player's money, as for the other games. Who owns which plot, and rent, travel between the browsers of one table over the existing team messages; each browser checks what it receives and keeps its own state in localStorage.
- The server score for this game follows the money a player has now, so paying rent lowers the rank (the other games keep their best value).
- The scenery follows the season: Christmas on the days the LMS is decorated for Noel, Tết around the lunar new year, a garden otherwise.

## Tried and ruled out
- Continuous effects such as falling snow: the board is drawn only while something moves, to stay smooth on 4 GB school computers. A permanent animation would break that.
- Committing PR screenshots under docs/games: that path is gitignored. They went to an assets-only branch instead.

## Watch out
- A student who edits the browser code can claim plots or skip rent; the server only limits how fast money can grow. Acceptable in a teacher-led class, not if game money ever becomes XP (ticket #420).
- Two students claiming one plot: the earlier server-clock time wins, the other is refunded. An owner who is offline collects no rent.
- The list of lunar new year dates ends in 2032.

In the code:
- src/features/games/town/engine/town-rules.ts, town-table.ts (rules, messages between table mates)
- src/features/games/town/student/town-match.tsx (sync, save key erg-town:<roomId>:<playerId>)
- src/features/games/town/engine/town-season.ts (?scene=noel|tet|garden forces a scene; ?flat forces the 2D board)
- Backend: games/TOWN.json with progress.live
