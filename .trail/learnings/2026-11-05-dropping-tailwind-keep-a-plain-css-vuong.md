---
title: "Dropping Tailwind: keep a plain-CSS reset, and keep BEM class names that are not Tailwind"
author: Vuong
date: 2026-11-05
branch: claude/elated-ishizaka-3f3102
cost: { minutes: 41, tokens: 298850 }
id: l-73ce5dfd
scope: repo
status: active
src: agent
touches:
  - scripts/design-token-baseline.json
  - src/features/lms/classroom/components/class-assignment-dialog.tsx
  - src/features/lms/classroom/components/class-management-page.tsx
  - src/features/lms/classroom/components/class-reports-workspace.tsx
  - src/features/lms/classroom/components/class-students-table.tsx
  - src/features/lms/classroom/components/classroom-mui-migration-policy.test.ts
  - src/features/lms/classroom/components/overview-workspace.tsx
  - src/features/lms/classroom/components/student-profile-detail-drawer.tsx
  - src/features/lms/components/assign-homework-desktop-view.tsx
  - src/features/lms/components/assign-homework-desktop-view/class-target-card.tsx
---

## Decided
- Tailwind is fully removed (packages, Vite plugin, @theme/@apply, theme.css, lib/utils twMerge). Only `className` that is Tailwind was converted to `sx`; `className` pointing at the repo's own plain CSS (BEM `classic-editor__*`, `quiz-*`, `erg-*`, `matching-puzzle__*`) stays, because those classes live in ~21k lines of hand-written CSS and porting them means rewriting that cascade.
- `src/utils/cn` is a plain string joiner (no tailwind-merge); it stays for joining those plain class names. Only `@/lib/utils` (twMerge) was deleted.
- Tailwind's preflight used to be the app's CSS reset. Removing it would bring back list bullets, default heading/paragraph margins, inline images and un-inherited button fonts, so a minimal equivalent reset lives in `@layer base` in globals.css (low priority, MUI styles still win).

## Tried and ruled out
- Porting the quiz-editor BEM CSS to `sx` in this pass: 12+ files share one stylesheet and state selectors; too large and risky, split it into its own project if wanted.

## Watch out
- Many files matched a naive `className=` grep without being Tailwind (a `className` field holding a school class name; policy tests that assert the string is absent). Classify by tokens, not by the keyword.
- Parallel agents edited shared files at once and some edits were overwritten (e.g. `player-ready-parts.tsx`, `player-ready-view.tsx` kept Tailwind strings). Re-scan for Tailwind tokens after merging agent work.

In the code: src/styles/globals.css (reset), src/styles/no-tailwind.policy.test.ts, src/utils/cn.ts.
