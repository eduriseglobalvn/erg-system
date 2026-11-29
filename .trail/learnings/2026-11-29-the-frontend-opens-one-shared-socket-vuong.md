---
title: The frontend opens one shared socket per tab and features follow topics on it; game rooms and the quiz clock use it
author: Vuong
date: 2026-11-29
branch: feat/realtime-socket
id: l-e273bedd
scope: repo
status: active
src: agent
touches:
  - src/components/quiz/player-shell-runtime/use-player-derived-state.ts
  - src/features/games/game-types.ts
  - src/features/games/hack/screens/transition-screens.tsx
  - src/features/games/room-state.test.ts
  - src/features/games/room-state.ts
  - src/features/games/use-game-socket.ts
  - src/features/lms/components/assign-homework-controller/use-assign-homework-submit.ts
  - src/features/lms/components/assign-homework-desktop-view/resource-step.tsx
---

## Decided
- `realtimeClient()` is one WebSocket per tab to `/ws`, opened with the first topic and closed with the last. It re-subscribes every topic after a reconnect, pings every 25 s (Cloudflare drops idle tunnels at 100 s), backs off 0.5–8 s for 5 tries, then shows "failed" but keeps retrying every 30 s.
- New features call `useRealtimeTopic(topic, onFrame)`; they do not open their own socket.
- Games no longer send `resume`: every subscribe gets a fresh `room.state` from the server. A server `{op:"closed"}` (same account opened the room elsewhere) ends that topic and the game shows "failed" instead of reconnecting and kicking the other device.
- The quiz player follows `attempt:<id>` and replaces its deadline with the pushed one (null = no limit; a test keeps its own quiz clock).
- Exercise bank has no duration. Time limit is set at assign time; empty = no limit, with a warning. Teachers change it on the progress page ("Đổi thời gian"): empty keeps it, 0 removes it.
## Watch out
- Hub error frames have no `seq`; `applyServerMessage` must not drop them or set lastSeq to NaN.
- The progress GraphQL does not return maxDurationMinutes, so the dialog cannot prefill the current duration.
In the code: src/lib/realtime/realtime-client.ts, src/lib/realtime/use-realtime-topic.ts, src/features/games/use-game-socket.ts, src/components/quiz/player-shell-runtime/use-player-derived-state.ts, src/features/lms/components/assignment-timing-dialog.tsx
