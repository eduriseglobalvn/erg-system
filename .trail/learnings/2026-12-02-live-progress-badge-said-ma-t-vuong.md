---
title: Live progress badge said Mất kết nối because a browser WebSocket cannot carry the bearer token
author: Vuong
date: 2026-12-02
branch: feat/live-monitor
id: l-f187a35c
scope: repo
status: active
src: agent
touches:
  - contracts/backend/erg-openapi.json
  - contracts/backend/erg-openapi.lock.json
  - src/components/quiz/player-shell-runtime/use-player-derived-state.ts
  - src/features/lms/components/assignment-progress-live.test.ts
  - src/features/lms/components/assignment-progress-live.ts
  - src/features/lms/components/assignment-progress-mobile/progress-student-row.tsx
  - src/features/lms/components/assignment-progress-mobile/use-remind-pending.ts
  - src/features/lms/components/homework-progress-page.test.ts
  - src/features/lms/components/homework-progress-page.tsx
  - src/lib/api/api-endpoints.ts
---

## Decided
The teacher progress page showed "Mất kết nối" in production: the browser WebSocket API cannot set an Authorization header, and the BFF cookie path is off in production, so the `/ws` upgrade had no credentials, the backend answered 401, and after 5 retries the client gave up. The token now travels as a WebSocket subprotocol: the client offers `["erg", "bearer.<token>"]` (fresh token per connect), the backend filter reads `Sec-WebSocket-Protocol` only on `/ws` and the server answers with `erg`, so the token is never echoed back.

## Tried and ruled out
Token in the query string: ends up in access logs and proxies. Reusing the token captured at page load: it expires during a long lesson, so reconnects failed again.

## Watch out
The server must select `erg`, never the `bearer.` entry, or browsers close the socket. Reading the subprotocol outside `/ws` would let any request authenticate that way.

In the code: FE `src/lib/realtime/realtime-client.ts`; BE `ErgAuthenticationFilter` and `RealtimeSocketConfig` (erg-spring-boot), test `SecurityHardeningTest`.
