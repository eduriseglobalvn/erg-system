---
title: "The student page waits up to two seconds for its banners and appears together with them, instead of keeping last visit's height"
author: Ngoc
date: 2026-12-30
branch: fix/550-student-first-load
cost: { minutes: 1, tokens: 1369 }
id: l-ab909f30
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-dashboard/components/student-banners.tsx
  - src/routes/portals/route-shared.tsx
  - src/features/elearning/class-leaderboard/components/class-leaderboard-page.tsx
  - scripts/pwa-precache-policy.mjs
---

## Decided
Issue #550: on a first visit the banners arrived after the page and pushed it down (layout shift 0.2 to 0.65), because there was no remembered height to hold. The page now shows a skeleton until the banner answers are in, for two seconds at most, and then page and banners appear together.
The student's first requests and the bold fonts start while the page's code is still downloading; before, they waited for the last piece of code. Measured on a production build with a mocked API, not on the real backend.

## Tried and ruled out
- Keeping the height the banners had last time: it cannot help on a first visit, and a new banner still pushed the page.
- Blaming something other than fonts for the late shift on the phone discussion page: the test that blocked fonts was broken (they still loaded). The bold font made the filter chips wider and wrapped a row.

## Watch out
- A failed request counts as pending again when a second component asks for it. Deciding "still loading" from that alone looped forever between skeleton and page, so the page remembers that it was shown.
- A skeleton and the real content in the same kind of container reuse one element, and the browser counts it as moved. Give the skeleton its own key.
- A banner slower than two seconds still pushes the page down.

In the code: `StudentBanners` (`WAIT_MS`), `prefetchStudentHome`, `LAB_COLD_PATH_ROOTS` must list the prefetch chunk so labs that work from the offline cache have it.
