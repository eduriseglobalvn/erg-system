---
title: "On the attendance page the class log is a narrow column and the mark buttons stretch, so no width is left empty and marks stay beside the name"
author: Ngoc
date: 2026-12-29
branch: fix/attendance-names-small-screens
cost: { minutes: 7, tokens: 156570 }
id: l-d8cd9c4b
scope: repo
status: active
replaces: l-c666720e
src: agent
touches:
  - src/features/class-log/attendance/components/period-attendance-page.tsx
---

## Decided
- The list takes the rest of the width and the class log is a narrow column, because the user wanted a vertical log panel with nothing empty on the right of a large monitor.
- The name column stops at 300px and the four mark buttons grow, because names far from their buttons lead teachers to mark the wrong pupil. The hovered row is tinted for the same reason: on 2560px the last button is still far from the name.
- The comment box starts at three lines and grows, because the user found a box stretched to the page height far too long. Space below the panel is accepted.
## Tried and ruled out
- A 648px list with a wide log panel: the user then asked for the log to be vertical.
- Two equal buttons at the bottom of the panel: the week link moved to the title row to save height.
## Watch out
- `maxWidth: 300` with `flex: "999 1 190px"` on the name is what lets the row wrap only under 190px of name; a 300px basis would wrap at a 1280px window.
In the code: `src/features/class-log/attendance/components/period-attendance-page.tsx`, `student-attendance-list.tsx`, `log-side-panel.tsx`.
