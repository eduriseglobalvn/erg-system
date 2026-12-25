---
title: "Unread messages and rank events reach a student as banners over the page, not only in the inbox"
author: Vuong
date: 2026-12-25
branch: feat/student-banners
id: l-030df6e2
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-pet/components/pet-gate.tsx
  - src/features/elearning/student-pet/pet-lines.ts
  - src/features/elearning/student-pet/pet-model.test.ts
  - src/features/elearning/student-pet/pet-talk.ts
  - src/features/notifications/components/notice-strip.tsx
  - src/features/notifications/components/important-notification-host.tsx
  - src/features/elearning/student-tier/components/student-game-banner.tsx
  - src/features/elearning/student-dashboard/components/student-banners.tsx
  - src/features/elearning/class-leaderboard/components/rank-running-events.tsx
---

## Decided
- The owner asked (25/12/2026) that system messages and game/rank events stand out on the student's screen as banners. Every unread message is now a banner (red Khẩn, amber Quan trọng, blue otherwise); only a message that requires "Đã đọc" (ack) stays a centre dialog.
- Rank events, the next reset and a rank pause are banners too, read from the rank data the student pages already load; no backend notification is created for them. Teachers see the same notices read-only on the leaderboard page.

## Tried and ruled out
- Mounting the banner in the page flow above the top menu: it scrolls away and a student who is scrolled down never sees a new message. It floats (position fixed) instead.
- Assembling the banners inside the student runtime file: a policy test caps that file at 400 lines.

## Watch out
- The tinted MUI Alert colours are see-through, so a floating banner needs an opaque card under it.
- No clock read during render (lint rule react-hooks/purity): "now" is the query's dataUpdatedAt.

In the code: `src/features/notifications/components/notice-strip.tsx`, `src/features/notifications/components/important-notification-host.tsx`, `src/features/elearning/student-tier/components/student-game-banner.tsx`, `src/features/elearning/student-dashboard/components/student-banners.tsx`, `src/features/elearning/class-leaderboard/components/rank-running-events.tsx`.
