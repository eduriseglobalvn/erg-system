---
title: "Attendance rows let the name take the space left and wrap, because window breakpoints do not know the sidebar's width"
author: Ngoc
date: 2026-12-29
branch: fix/attendance-names-small-screens
cost: { minutes: 36, tokens: 313536 }
id: l-c666720e
scope: repo
status: active
src: agent
touches:
  - src/features/class-log/attendance/components/student-attendance-list.tsx
---

## Decided
- The pupil's name is one wrapping text and the row is `flex-wrap` (name `flex: 999 1 190px`, buttons `flex: 1 1 280px`), so the buttons drop under the name when the card is narrow. Window breakpoints cannot do this: the 264px sidebar is not part of them, and at 1536px (Full HD at 125% Windows zoom) the three-column layout left 190px for a fixed 200px family-name column, so the given name shrank to 0px on every row.
- The owner approved (29/12/2026) the day's lessons as one row of buttons above the list instead of a left column, because that frees the width the names need, and asked for less text on the screen.
## Tried and ruled out
- Container queries: they need Safari 16 and the oldest pupil/teacher devices run Safari 15.
- `ergMobileDockAnchor` as the `bottom` of the sticky save bar: sticky already counts the padding `<main>` keeps for the dock, so the bar rose twice and covered the last pupil's buttons. `bottom: 0` is right.
## Watch out
- Check the page at 1536px with the sidebar open, not only at 1280 and 1920: the old layout looked fine at both.

In the code: src/features/class-log/attendance/components/student-attendance-list.tsx, log-side-panel.tsx, period-rail.tsx, period-attendance-page.tsx.
