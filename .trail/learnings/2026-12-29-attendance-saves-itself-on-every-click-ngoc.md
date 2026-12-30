---
title: Attendance saves itself on every click and no longer holds the class log; later periods of a double lesson follow from the page
author: Ngoc
date: 2026-12-29
branch: fix/attendance-names-small-screens
cost: { minutes: 7, tokens: 191884 }
id: l-b39b1a7a
scope: repo
status: active
replaces: l-31e3e833
src: agent
touches:
  - src/features/class-log/attendance/components/student-attendance-list.tsx
---

## Decided
- The user removed the class log panel and the save button: every pupil starts present, the teacher only clicks the absent
  or late ones. The actual lesson and the comment are edited on the class log page only, because it already saves by itself.
- The page itself sends each change on to the later periods of a double lesson. The server copies marks only on the first
  save, so with every click saved, the later periods would have kept the first click only.
- A later period follows only while it still agrees with the earlier one, so a pupil marked on their own there is left alone.
- Work left by an earlier visit is shown as unsaved and waits for the teacher, because sending it unseen could write over
  newer marks.
- The family name and the given name are two columns with a minimum width each, and "Trạng thái" is centred over fixed
  88px buttons, as the user chose.
## Watch out
- A save must send the period's own comment and lessons back: an empty comment clears the stored one.
- A click on the real page now writes real attendance. Try the page out against a mocked API.
In the code: `src/features/class-log/attendance/use-attendance-autosave.ts`, `followMark` and `lessonRun` in
`attendance-model.ts`, `src/features/class-log/attendance/components/student-attendance-list.tsx`.
