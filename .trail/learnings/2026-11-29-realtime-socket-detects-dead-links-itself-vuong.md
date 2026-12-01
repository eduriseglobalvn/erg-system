---
title: Realtime socket detects dead links itself and spreads reconnects
author: Vuong
date: 2026-11-29
branch: feat/realtime-socket
id: l-1cbe9d3a
scope: repo
status: active
src: agent
touches:
  - src/lib/realtime/realtime-client.test.ts
  - src/lib/realtime/realtime-client.ts
---

## Decided
- The shared /ws client treats a ping tick with nothing heard since the previous ping as a dead link: it drops the socket locally and reconnects, without waiting for a close event that may never come (half-open TCP, sleeping laptop, proxy that silently dropped it).
- Reconnect backoff is multiplied by a random 0.5–1 so a whole class does not reconnect at the same instant after a server restart. Tomcat accept-count is 100; a burst of 1000 connects at once is refused at the TCP backlog (seen in the load test).
- The shared client retries at once on the browser "online" event.

## Watch out
- The server also sends protocol pings every 25 s (browsers answer them even in throttled background tabs). The JS ping may be throttled to about once a minute in hidden tabs, which is why the server ping keeps nginx (60 s) and Cloudflare (100 s) from closing the socket.

In the code: src/lib/realtime/realtime-client.ts (connect/lost, defaultBackoff, realtimeClient).
