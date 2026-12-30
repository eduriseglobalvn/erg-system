---
title: Attendance mark buttons keep one size on every desktop width; the room left on a large monitor stays empty inside the row
author: Ngoc
date: 2026-12-29
branch: fix/attendance-names-small-screens
cost: { minutes: 2, tokens: 8010 }
id: l-45ff4f61
scope: repo
status: active
replaces: l-d8cd9c4b
src: agent
touches:
  - src/features/class-log/attendance/components/student-attendance-list.tsx
---

## Decided
- Each mark button is 88px from 900px up, because the user saw them stretch on a large monitor and asked for a fixed size. Phones still share the row's width.
- The name column stops at 300px so the buttons stay beside it, because a far name makes teachers mark the wrong pupil. The hovered row is tinted.
- The class log is a narrow column (300 to 420px) and its comment box starts at three lines and grows, because the user wanted it vertical and found a page-high box too long.
## Tried and ruled out
- Stretching the buttons to fill the row: rejected by the user on sight.
- A 648px list with a wide log panel, and a multi-column list: both rejected earlier.
## Watch out
- The name's basis is 190px, not 300px, because a larger basis makes the row wrap at a 1280px window.
In the code: `src/features/class-log/attendance/components/student-attendance-list.tsx`, `period-attendance-page.tsx`, `log-side-panel.tsx`.
