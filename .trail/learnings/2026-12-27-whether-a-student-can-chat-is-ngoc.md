---
title: "Whether a student can chat is decided by the chat hook, never by the inbox portal"
author: Ngoc
date: 2026-12-27
branch: fix/chat-private-messages
id: l-cc2cb134
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/chat/components/chat-workspace.test.tsx
  - src/features/elearning/chat/components/support-popup.test.tsx
  - src/features/elearning/chat/realtime/use-chat-conversation.test.ts
  - src/features/elearning/chat/realtime/use-chat-conversation.ts
  - src/features/elearning/student-dashboard/components/student-dashboard-mobile-ui.policy.test.ts
  - src/features/elearning/student-dashboard/components/student-dashboard-workspace-runtime.tsx
  - src/features/elearning/student-dashboard/components/student-inbox-view.test.tsx
  - src/features/elearning/student-dashboard/components/student-inbox-view.tsx
  - src/features/lms/components/lms-teacher-shell-utils.ts
  - src/features/lms/components/lms-teacher-shell.test.ts
---

## Decided
- Show student chat entry points when the chat unread count is available, because a student who signs in at the shared login page reads the teacher-side ("lms") inbox and a portal check hides chat from them.
- Teachers see unread chat messages as a menu badge, because the server sends no push to anyone who is online and a teacher counts as online on every page.
In the code: `src/features/elearning/student-dashboard/components/student-inbox-view.tsx` takes a `chat` prop, set from `chat.unreadCount !== undefined` in `student-dashboard-workspace-runtime.tsx`; the badge comes from `withUnreadBadges` in `src/features/lms/components/lms-teacher-shell-utils.ts`.
## Tried and ruled out
- `portal === "elearning"`: it hid the phone "Tin nhắn" tab for students from `/login`, while opening `?tab=messages` directly still worked.
