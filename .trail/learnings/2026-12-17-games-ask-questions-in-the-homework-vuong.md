---
title: "Games ask questions in the homework player itself, not in a card of their own"
author: Vuong
date: 2026-12-17
branch: claude/game
id: l-160cbeb2
scope: repo
status: active
src: agent
touches:
  - src/components/quiz/mobile-player-shell.tsx
  - src/components/quiz/player-shell-runtime/player-desktop-layout.tsx
  - src/components/quiz/player-web-frame.tsx
  - src/features/games/climb/student/use-rounds.ts
  - src/features/games/climb/ui/question-card.tsx
  - src/platform/workspaces/workspace-route.ts
---

## Decided
The owner asked (17/12/2026) that a game reuses the LMS screen for doing homework and the way of answering, with no question UI of its own. The screen is large, centred, and the game behind it is blurred. So a climb question is the practice player: answer, "Kết quả", then "Câu tiếp"; "Nộp bài" ends the round.

In the code: `src/features/games/climb/ui/question-card.tsx` only wires `PlayerDesktopLayout` / `MobilePlayerShell` to the game server. Their `embedded` prop hides "Thoát" and "Đánh dấu", which mean nothing inside a round.

## Tried and ruled out
- A game panel around the LMS question components, then a white card with the LMS sizes: the owner refused both, because the frame and the flow were still our own.
- Sending single choice on the first tap and moving on by a timer: not how homework works, and the student has no time to read why an answer was wrong.

## Watch out
- The server deals one question at a time, so the question list shows progress only; its cells cannot open another question.
- The hint row is replaced by a footer message: the homework text promises jumping between questions.
