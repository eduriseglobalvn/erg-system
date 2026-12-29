---
title: "The attendance list fills the width beside a narrow class log, and spare width becomes gaps between fixed-size mark buttons"
author: Ngoc
date: 2026-12-29
branch: fix/attendance-names-small-screens
cost: { minutes: 3, tokens: 13848 }
id: l-31e3e833
scope: repo
status: active
replaces: l-45ff4f61
src: agent
touches:
  - src/features/class-log/attendance/components/student-attendance-list.tsx
---

## Decided
- The class log is a fixed 300px column and the list takes the rest, because the user wants a narrow vertical log and nothing empty on the right.
- Mark buttons stay 88px from 900px up; spare width goes to the name (up to 440px) and to the gaps between buttons, because the user rejected buttons that stretch and a white gap after the last one.
- The name stops at 440px, because a name far from the first button makes teachers mark the wrong pupil. The hovered row is tinted.
## Tried and ruled out
- Stretching buttons, a list fitted to its buttons with a wide log, and two or three list columns: the user saw each and chose this instead.
## Watch out
- The name's basis is 190px and the buttons' is 352px, because larger values make the row wrap at a 960px window.
In the code: `src/features/class-log/attendance/components/student-attendance-list.tsx`, `period-attendance-page.tsx`, `log-side-panel.tsx`.
