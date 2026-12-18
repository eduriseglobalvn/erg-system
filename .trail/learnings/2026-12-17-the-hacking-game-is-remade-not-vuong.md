---
title: "The hacking game is remade, not replaced: keep hacking, but every gain comes from a right answer"
author: Vuong
date: 2026-12-17
branch: claude/hack-remake-a75347
cost: { minutes: 15, tokens: 280454 }
id: l-8e398ce5
scope: repo
status: active
src: agent
touches:
  - scripts/game-art/firewall/scene.py
  - src/components/quiz/mobile-player-shell.tsx
  - src/components/quiz/player-shell-runtime/player-desktop-layout.tsx
  - src/components/quiz/player-web-frame.tsx
  - src/features/games/climb/student/use-rounds.ts
  - src/features/games/climb/ui/question-card.test.tsx
  - src/features/games/climb/ui/question-card.tsx
  - docs/superpowers/specs/2026-12-17-tuong-lua-design.md
---

## Decided
- The owner wants the hacking gameplay kept and made better. A different game idea becomes a separate new game, after this one.
- Students said the old game felt like a copy, so luck is out (mystery packs, stealing 10% of coins) and so is the 15 second emergency patch that interrupted a question.
- A lock on a student's machine is a question that student got right; whoever hacks it has to answer that same question. Wrong questions become holes and come back later.
- The new rules, the name "Tường Lửa" and the art were still waiting for the owner's approval on 17 Dec 2026.

## Tried and ruled out
- Replacing hacking with a cooperative island game: the owner turned it down as a replacement.
- Flat SVG art: the owner found it ugly. The scene is a Blender render.

## Watch out
- The shared game design artifact is full, 512 of 512 files, mostly pet pictures. New screens have to share one board, or old files must go first, with the owner's yes.
- Cycles on the 4 GB card once failed with "Illegal address in CUDA queue"; running the same render again worked.

In the code: scripts/game-art/firewall/scene.py takes <out.png> <scale%> <samples> [phone|door] and prints where the name tags go. The full rules are in docs/superpowers/specs/2026-12-17-tuong-lua-design.md, which git ignores, so it exists only on the owner's machine. Pairs and teams already exist in the room engine (GameEngine.shuffleTeams); 50 students at size 4 gives 13 groups.
