---
title: Teacher assign setup is one compact row; long kind and supplementary rules live in info tooltips
author: Vuong
date: 2026-12-11
branch: fix/assign-setup-compact
id: l-95f89edd
scope: repo
status: active
src: agent
touches:
  - src/features/lms/components/assign-homework-desktop-view/setup-card.tsx
  - src/features/lms/components/assignment-kind-field.tsx
  - src/test/e2e/assignment-kind.spec.ts
---

## Decided
- Owner asked (11/12/2026) to shrink the desktop "Thiết lập giao bài" card so the student list gets room. Fields sit in one auto-fit grid row; "Loại bài" is a Luyện tập | Kiểm tra toggle; the rule text for each kind and the "Bài bổ sung" explanation stay word-for-word but move into (i) tooltips. Do not bring the long descriptions back as visible text on this card.
- The radio version with descriptions is kept for the mobile flow and the quick-assign dialog, which have their own layouts.

## Watch out
- The same desktop card renders below md on tablets (only the page header hides on mobile); the true phone screen is the separate mobile flow.
- E2E selectors for the kind are now buttons (aria-pressed), not radios. The duration label "Thời gian làm bài (phút)" is kept because the e2e spec queries it.
- Previewing a worktree: a side session cannot edit the main folder's .claude/launch.json. Start vite from the worktree in the background instead, with a local .env.fixtures.local holding BACKEND_URL plus the auth-bypass and runtime-fixture flags, on a spare port, then open http://lms.localhost:<port>/teacher/homework/assign.

In the code:
- src/features/lms/components/assign-homework-desktop-view/setup-card.tsx
- src/features/lms/components/assignment-kind-field.tsx (AssignmentKindToggle, InfoTip)
- src/test/e2e/assignment-kind.spec.ts
- node node_modules/vite/bin/vite.js . --mode fixtures --port 3011
