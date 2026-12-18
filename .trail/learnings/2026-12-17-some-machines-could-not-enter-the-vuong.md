---
title: "Some machines could not enter the game room: late class list, a refused token reused, and hidden reasons"
author: Vuong
date: 2026-12-17
branch: claude/hack-remake-a75347
cost: { minutes: 11, tokens: 258444 }
id: l-cdd00d39
scope: repo
status: active
src: agent
touches:
  - src/lib/realtime/realtime-client.ts
---

## Decided
Feedback "some machines get into the game room, others do not" had no error text with it, and it was never reproduced on a real school machine. Reading the whole way in found three real causes that differ per student or per machine, and all three are fixed:
- The class list was read once when the room opened. A student added to the class, or given a login, after that was told "not in this class". Joining now looks the student up again.
- The live socket kept offering a token the server had already refused. Another tab of the same remembered sign-in that refreshes ends this tab's token early; normal requests recover from a 401, the socket could not, because a browser hides the 401. It now asks for a new token once after a refusal, not on every retry, so a network that blocks sockets does not rotate tokens for ever.
- The reason was hidden: "game already started" was shown as a network problem, and a refused room stayed on "connecting" for ever. Both games now show the same named reasons.

## Tried and ruled out
- Stale app version without an update prompt on the game page: wrong, the update banner is mounted for the whole app.
- Student session stored in a slot the socket does not read: real in the code, but the login page of the LMS host never uses that slot, so it cannot explain the feedback.

## Watch out
- A school network that blocks WebSocket is still not solved, only named on screen ("Không mở được kết nối trực tiếp"). If teachers report that line, add a fallback transport.
- Two students on one account still kick each other out by design.

In the code: src/features/games/room-problem.ts, src/lib/realtime/realtime-client.ts (`refusals`), backend GameRoomService.inClass.
