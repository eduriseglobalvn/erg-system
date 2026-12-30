---
title: POP screen v2: the whole board from above, everything else in a side panel
author: Vuong
date: 2026-12-30
branch: feat/pop-rules-v2
id: l-c41d08f2
scope: repo
status: active
src: agent
touches:
  - src/features/games/pop/student/pop-match.tsx
  - src/features/games/pop/engine/pop-view-3d.ts
  - src/features/games/pop/engine/start-pop.ts
  - src/features/games/pop/ui/pop-copy.ts
---

## Decided
- The owner said (30/12/2026) he could not understand the rules and the game was boring; earlier he said the HUD covered the character. Now nothing is drawn over the maze: clock, score, powers, table ranking, the four rules and the table's feed sit in a 300 px panel on the right, and the camera shows the whole board from nearly overhead.
- The squares a balloon's water will reach blink blue (reachOf in pop-model): that is the one thing a new player has to learn, so the screen shows it instead of explaining it.
- The four rules are always on screen and again on the card before every round. Rules come from POP_RULES / POP_RULES_SHORT in pop-copy.ts only.
- Questions use the shared QuestionCard (owner decision 17/12): round kinds RESPAWN (in a bubble) and CHEST (golden chest).

## Tried and ruled out
- A follow camera close to the player: half the board was hidden, so a player could not see who was coming.
- HUD chips over the canvas corners: they covered the player at seat 0.
- performance.now() as the React key of a feed line: two notes of one message get the same key and stale lines stay in the list. Use a counter.

## Watch out
- A quick tap must still walk one square: start-pop keeps a tap buffer, do not read only the keys that are down.
- pop-*.ts canvas colours are hex by design; their counts in scripts/design-token-baseline.json are edited by hand, never with --update.
- The backend branch of the same name must be on dev first or together.
