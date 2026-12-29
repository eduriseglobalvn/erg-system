---
title: "Attendance rows let the name take the space left and wrap, because window breakpoints do not know the sidebar's width"
author: Ngoc
date: 2026-12-29
branch: fix/attendance-names-small-screens
cost: { minutes: 49, tokens: 372964 }
id: l-c666720e
scope: repo
status: active
src: agent
touches:
  - src/features/class-log/attendance/components/student-attendance-list.tsx
  - src/features/class-log/attendance/components/period-attendance-page.tsx
  - src/features/class-log/attendance/attendance-copy.ts
  - src/features/class-log/attendance/components/log-side-panel.tsx
  - src/features/class-log/attendance/components/period-rail.tsx
  - src/features/class-log/attendance/components/student-attendance-list.test.tsx
  - src/features/help/guides/teacher-guide.ts
  - src/features/help/guides/teacher-news.ts
  - src/test/e2e/class-log-teaching-hours.spec.ts
---

## Decided
- The pupil's name is one wrapping text and the row is `flex-wrap` (name `flex: 999 1 190px`, buttons `flex: 1 1 280px`), so the buttons drop under the name when the card is narrow. Window breakpoints cannot do this: the 264px sidebar is not part of them, and at 1536px (Full HD at 125% Windows zoom) the three-column layout left 190px for a fixed 200px family-name column, so the given name shrank to 0px on every row.
- The owner approved (29/12/2026) the day's lessons as one row of buttons above the list instead of a left column, because that frees the width the names need, and asked for less text on the screen.
- The user rejected a capped page on 29/12/2026 because half of a wide monitor stayed empty. The list now fills the width in columns read top to bottom, which also shows a class of 46 without scrolling at about 2800px.
- Columns are CSS multi-column with a minimum width, because it follows the card's real width (sidebar open or closed) without breakpoints and works in Safari 15.

## Tried and ruled out
- Container queries: they need Safari 16 and the oldest pupil/teacher devices run Safari 15.
- `ergMobileDockAnchor` as the `bottom` of the sticky save bar: sticky already counts the padding `<main>` keeps for the dock, so the bar rose twice and covered the last pupil's buttons. `bottom: 0` is right.
- A 1240px cap on the page: it kept names close to their buttons but left the right side blank.
- One full-width column: at 1920px the name sat about 800px away from its buttons, hard to follow across the row.

## Watch out
- Check the page at 1536px with the sidebar open, not only at 1280 and 1920: the old layout looked fine at both.

In the code: src/features/class-log/attendance/components/student-attendance-list.tsx, log-side-panel.tsx, period-rail.tsx, period-attendance-page.tsx.
- Below about 514px per column the buttons drop under the name, so do not lower the 520px minimum without checking 1700px and 1920px.

In the code: `columns: "520px 3"` in src/features/class-log/attendance/components/student-attendance-list.tsx; grid in period-attendance-page.tsx.
