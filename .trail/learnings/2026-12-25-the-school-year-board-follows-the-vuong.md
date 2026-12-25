---
title: "The school-year class board is ordered by rank, and shows the XP inside the division, not the XP sum"
author: Vuong
date: 2026-12-25
branch: feat/leaderboard-by-rank
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/class-leaderboard/components/leaderboard-podium.tsx
  - src/features/elearning/class-leaderboard/components/class-leaderboard-table.tsx
  - src/features/elearning/class-leaderboard/components/chase-strip.tsx
---

## Decided
- The owner asked (25/12/2026) that places move when a student goes up a division or a tier, and that the big XP number becomes a rank line with the XP in that division under it.
- The backend orders the COURSE board by `standing` (XP climbed on the rank ladder). Every gap ("còn 40 XP") and bar uses `standing`; `lp` is only for showing. `xp` (the season's sum) stays for "XP năm học" and the class totals.

## Watch out
- The season's XP sum and the rank do not agree: demotions, lost promotion series and old ladder sizes change one without the other. Never compute a gap from `xp`.
