---
title: "Attendance rows let the name take the space left and wrap, because window breakpoints do not know the sidebar's width"
author: Ngoc
date: 2026-12-29
branch: fix/attendance-names-small-screens
cost: { minutes: 75, tokens: 647403 }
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
  - src/components/pwa/pwa-install-banner.tsx
---

## Decided
- The pupil's name is one wrapping text and the row is `flex-wrap` (name `flex: 999 1 190px`, buttons `flex: 1 1 280px`), so the buttons drop under the name when the card is narrow. Window breakpoints cannot do this: the 264px sidebar is not part of them, and at 1536px (Full HD at 125% Windows zoom) the three-column layout left 190px for a fixed 200px family-name column, so the given name shrank to 0px on every row.
- The owner approved (29/12/2026) the day's lessons as one row of buttons above the list instead of a left column, because that frees the width the names need, and asked for less text on the screen.
- The user rejected a capped page on 29/12/2026 because half of a wide monitor stayed empty. The list now fills the width in columns read top to bottom, which also shows a class of 46 without scrolling at about 2800px.
- Columns are CSS multi-column with a minimum width, because it follows the card's real width (sidebar open or closed) without breakpoints and works in Safari 15.
- The user rejected the two or three column row list on 29/12/2026 as odd looking. Each pupil is now one cell with the marks right under the name; as many cells per row as fit. This fills any width and keeps name and buttons together.
- The selected "Có mặt" is neutral (white, dark text). 46 green pills were louder than the few absent pupils, who are what the teacher needs to see; those cells are tinted instead.
- Left/right arrows move by one pupil, up/down by one row, because the list is now a grid.
- On 29/12/2026 the user saw three layouts on a wide monitor and asked to go back to the first: one pupil per row, green "Có mặt", page capped at 1240px, blank space on the right of a very wide window. This takes over from the column and cell-board decisions saved earlier the same day.
- The user picked this from preview images on 29/12/2026: on wide screens a name far from its buttons makes teachers mark the wrong pupil, so the list is held to a narrow width and the log panel fills the rest. This takes over from the capped page saved earlier the same day.
- The log fields flow into two or three columns when their panel is wide, so nothing stretches across a whole monitor.
- The bottom menu slides away on scroll, but the space the page reserves for it stays. A sticky bar at zero therefore floated 88px above the edge with pupils showing underneath. Its offset now follows the menu and takes the reserved space off, and a strip in the page colour covers what is below it.
- Fixed, because a sticky bar cannot rise above the top of its list: on a short phone, opening the class log at the top of the page pushed the save button off the screen. This takes over from the sticky offset saved earlier the same day.
- The bar adds the height of the "Cài ERG" banner, which covered the save button on a real phone session.

## Tried and ruled out
- Container queries: they need Safari 16 and the oldest pupil/teacher devices run Safari 15.
- `ergMobileDockAnchor` as the `bottom` of the sticky save bar: sticky already counts the padding `<main>` keeps for the dock, so the bar rose twice and covered the last pupil's buttons. `bottom: 0` is right.
- A 1240px cap on the page: it kept names close to their buttons but left the right side blank.
- One full-width column: at 1920px the name sat about 800px away from its buttons, hard to follow across the row.
- Rows split into two or three columns: names stayed far from their buttons and the columns ended at different heights. This takes over from the column decision made earlier the same day.
- Rows in two or three columns filling the width: the user found it odd looking.
- A board of pupil cells with marks under the name and neutral "Có mặt": built and tested, the user preferred the rows.
- A full-width list with the buttons moved next to the name: it left a large blank area inside every row.

## Watch out
- Check the page at 1536px with the sidebar open, not only at 1280 and 1920: the old layout looked fine at both.

In the code: src/features/class-log/attendance/components/student-attendance-list.tsx, log-side-panel.tsx, period-rail.tsx, period-attendance-page.tsx.
- Below about 514px per column the buttons drop under the name, so do not lower the 520px minimum without checking 1700px and 1920px.

In the code: `columns: "520px 3"` in src/features/class-log/attendance/components/student-attendance-list.tsx; grid in period-attendance-page.tsx.
- Below about 272px per cell the four marks no longer fit on one line.

In the code: src/features/class-log/attendance/components/student-attendance-list.tsx (grid, `minmax(min(100%, 272px), 1fr)`), arrow keys in use-period-attendance.ts.
- Do not widen the page or split the list again to fill the right side without asking the user first.

In the code: maxWidth 1240 in src/features/class-log/attendance/components/period-attendance-page.tsx; rows in student-attendance-list.tsx. The two dropped layouts are in commits 17f0a83a and a2152996.
- Blank space under the log panel on very wide screens is known and accepted.
- Show the user preview images before changing this layout again.

In the code: `minmax(0, 648px) minmax(260px, 1fr)` in src/features/class-log/attendance/components/period-attendance-page.tsx; auto-fit grid in log-side-panel.tsx.
- Check phone layouts after scrolling, not only at the top: the menu is still there at the top and the fault does not show.
- The round island button in local screenshots is a developer tool, not part of the app.

In the code: `ergMobileDockAnchor(8) - ergMobileDockClearance()` in LogBar, src/features/class-log/attendance/components/log-side-panel.tsx.
- Sample-data checks do not show the install banner. Check phone screens with it showing, and with the log open at the top of the page on a 320x568 screen.

In the code: LogBar in src/features/class-log/attendance/components/log-side-panel.tsx, `--erg-pwa-banner-lift` set by src/components/pwa/pwa-install-banner.tsx.
